import { createHash, timingSafeEqual } from "node:crypto";
import { syncPlusVibe } from "@/lib/plusvibe-sync";

export const dynamic = "force-dynamic";
type RangeKey = "7d" | "30d" | "60d" | "90d" | "all";

function authorized(request: Request) {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const supplied = request.headers.get("x-venluto-worker-signature") ?? "";
  if (!databaseUrl || !supplied) return false;
  const expected = createHash("sha256").update(`venluto-analytics:${databaseUrl}`).digest("hex");
  const left = Buffer.from(supplied), right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { clientId?: number; range?: RangeKey };
  if (!body.clientId || !body.range || !["7d", "30d", "60d", "90d", "all"].includes(body.range)) return Response.json({ error: "clientId and a valid range are required" }, { status: 400 });
  try { return Response.json(await syncPlusVibe(body.range, Number(body.clientId), true)); }
  catch (error) { console.error("[Background PlusVibe] refresh failed", { clientId: body.clientId, range: body.range, error }); return Response.json({ error: error instanceof Error ? error.message : "PlusVibe refresh failed" }, { status: 500 }); }
}
