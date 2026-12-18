import { ensureDatabase, normalizeEmail, sql } from "@/lib/db";

type RangeKey = "7d" | "30d" | "60d" | "90d" | "all";
type Json = Record<string, unknown>;
const API = "https://api.plusvibe.ai/api/v1";
const POSITIVE_LABELS = ["INTERESTED", "MEETING_BOOKED", "INFORMATION_REQUEST", "POSITIVE_REPLY"];
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
let nextRequestAt = 0;

async function plusvibe(path: string) {
  const apiKey = process.env.PLUSVIBE_API_KEY;
  if (!apiKey) throw new Error("PLUSVIBE_API_KEY is not configured");
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = Math.max(0, nextRequestAt - Date.now());
    nextRequestAt = Math.max(Date.now(), nextRequestAt) + 500;
    if (wait) await sleep(wait);
    const response = await fetch(`${API}${path}`, { headers: { "x-api-key": apiKey }, cache: "no-store" });
    if (response.ok) return response.json() as Promise<unknown>;
    const detail = (await response.text()).slice(0, 240);
    if (response.status === 429 && attempt < 4) {
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    throw new Error(`PlusVibe ${path} returned ${response.status}: ${detail}`);
  }
  throw new Error(`PlusVibe ${path} exceeded retry limit`);
}

const rowsOf = (value: unknown, keys: string[] = ["data"]) => {
  if (Array.isArray(value)) return value as Json[];
  const object = value && typeof value === "object" ? value as Json : {};
  for (const key of keys) if (Array.isArray(object[key])) return object[key] as Json[];
  return Object.values(object).filter(item => item && typeof item === "object") as Json[];
};

const plain = (value: unknown) => String(value ?? "")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_match, href: string, label: string) => `[${label.replace(/<[^>]*>/g, " ").trim() || href}](${href})`)
  .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li)>/gi, "\n\n").replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;|&#160;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'")
  .replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n[ \t]+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

const rangeDates = (range: RangeKey) => {
  const end = new Date(), start = new Date();
  if (range === "all") start.setUTCFullYear(2020, 0, 1);
  else start.setUTCDate(start.getUTCDate() + 1 - Number(range.slice(0, -1)));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
};

const phone = (lead: Json) => {
  let digits = String(lead.phone_number ?? lead.phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
};

async function allThreads(workspaceId: string, label: string) {
  const rows: Json[] = [];
  let trail = "";
  do {
    const response = await plusvibe(`/unibox/threads?workspace_id=${workspaceId}&label=${encodeURIComponent(label)}&limit=100&page_trail=${encodeURIComponent(trail)}`) as Json;
    rows.push(...rowsOf(response));
    trail = String(response.page_trail ?? "");
  } while (trail);
  return rows;
}

async function leadRecord(workspaceId: string, email: string) {
  const result = await plusvibe(`/lead/workspace-leads?workspace_id=${workspaceId}&email=${encodeURIComponent(email)}&page=1&limit=10`);
  return rowsOf(result, ["data", "leads"])[0] ?? {};
}

async function threadMessages(workspaceId: string, thread: Json) {
  const lead = normalizeEmail(String(thread.lead ?? ""));
  const campaignId = String(thread.campaign_id ?? "");
  const [received, sent] = await Promise.all([
    plusvibe(`/unibox/emails?workspace_id=${workspaceId}&thread_id=${encodeURIComponent(String(thread.thread_id ?? ""))}&email_type=all&page_trail=`),
    plusvibe(`/unibox/campaign-emails?workspace_id=${workspaceId}&lead=${encodeURIComponent(lead)}&campaign_id=${encodeURIComponent(campaignId)}`),
  ]);
  const inbound = rowsOf(received).map((message, index) => ({
    id: String(message.id ?? message.message_id ?? `${thread.thread_id}:in:${index}`), direction: "inbound" as const,
    senderName: String((message.from_address_json as Json[] | undefined)?.[0]?.name ?? lead), senderEmail: String(message.from_address_email ?? lead),
    body: plain((message.body as Json | undefined)?.text ?? message.content_preview ?? ""), sentAt: String(message.timestamp_created ?? message.timestamp ?? new Date().toISOString()),
  }));
  const outbound = rowsOf(sent).map((message, index) => ({
    id: String(message.id ?? message.message_id ?? `${thread.thread_id}:out:${index}`), direction: "outbound" as const,
    senderName: "Venluto team", senderEmail: String(message.eaccount ?? "") || null,
    body: plain(message.body ?? ""), sentAt: String(message.sent_on ?? message.timestamp_created ?? new Date().toISOString()),
  }));
  return [...outbound, ...inbound].filter(message => message.body).sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}

async function saveOpportunity(clientId: number, campaignId: number, workspaceId: string, thread: Json) {
  const email = normalizeEmail(String(thread.lead ?? ""));
  if (!email) return false;
  const messages = await threadMessages(workspaceId, thread);
  if (!messages.some(message => message.direction === "inbound")) return false;
  const lead = await leadRecord(workspaceId, email);
  const actualEmail = normalizeEmail(String(lead.actual_replied_from ?? email)) || email;
  const domain = String(lead.company_website ?? actualEmail.split("@")[1] ?? "unknown.local").replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  const [company] = await sql`INSERT INTO companies(name,domain) VALUES (${String(lead.company_name ?? domain)},${domain}) ON CONFLICT(domain) DO UPDATE SET name=COALESCE(NULLIF(EXCLUDED.name,''),companies.name) RETURNING id`;
  const linkedIn = String(lead.linkedin_person_url ?? "").trim() || null;
  const leadPhone = phone(lead);
  let [prospect] = await sql`SELECT id FROM prospects WHERE normalized_email=ANY(${[email, actualEmail]}) LIMIT 1`;
  // Conversation history is prospect-wide. Never share a record from another workspace.
  if (prospect) {
    const owners = await sql`SELECT client_id FROM client_prospects WHERE prospect_id=${prospect.id}`;
    if (!owners.length || owners.some(owner => Number(owner.client_id) !== clientId)) {
      console.warn("Skipping PlusVibe prospect with incompatible workspace", prospect.id);
      return false;
    }
  }
  if (!prospect) [prospect] = await sql`INSERT INTO prospects(first_name,last_name,email,normalized_email,title,source,status,pipeline_tag,company_id,next_action,deadline_at,phone,linkedin_url) VALUES (${String(lead.first_name ?? "")},${String(lead.last_name ?? "")},${actualEmail},${actualEmail},${String(lead.job_title ?? "")},'PlusVibe','action_due','opportunity',${company.id},'Respond to positive reply',NOW(),${leadPhone},${linkedIn}) RETURNING id`;
  else await sql`UPDATE prospects SET first_name=COALESCE(NULLIF(${String(lead.first_name ?? "")},''),first_name),last_name=COALESCE(NULLIF(${String(lead.last_name ?? "")},''),last_name),title=COALESCE(NULLIF(${String(lead.job_title ?? "")},''),title),company_id=${company.id},phone=COALESCE(${leadPhone},phone),linkedin_url=COALESCE(${linkedIn},linkedin_url),updated_at=NOW() WHERE id=${prospect.id}`;
  await sql`INSERT INTO client_prospects(client_id,prospect_id) VALUES (${clientId},${prospect.id}) ON CONFLICT DO NOTHING`;

  for (const message of messages) await sql`INSERT INTO conversation_messages(prospect_id,campaign_id,external_id,direction,sender_name,sender_email,body,sent_at) VALUES (${prospect.id},${campaignId},${`plusvibe:${message.id}`},${message.direction},${message.senderName},${message.senderEmail},${message.body},${message.sentAt}) ON CONFLICT(external_id) DO UPDATE SET body=EXCLUDED.body,sent_at=EXCLUDED.sent_at,sender_name=EXCLUDED.sender_name,sender_email=EXCLUDED.sender_email`;
  const latestInbound = [...messages].reverse().find(message => message.direction === "inbound");
  if (!latestInbound) return false;
  const label = String(thread.label ?? "INTERESTED").toUpperCase();
  const category = label === "MEETING_BOOKED" ? "Meeting Request" : label === "INFORMATION_REQUEST" ? "Information Request" : "Interested";
  await sql`INSERT INTO replies(prospect_id,campaign_id,provider_reply_id,body,sentiment,reply_category,received_at) VALUES (${prospect.id},${campaignId},${`plusvibe:${String((thread.latest_message as Json | undefined)?.id ?? latestInbound.id)}`},${latestInbound.body},'positive',${category},${latestInbound.sentAt}) ON CONFLICT(provider_reply_id) DO UPDATE SET body=EXCLUDED.body,reply_category=EXCLUDED.reply_category,received_at=EXCLUDED.received_at`;
  return true;
}

async function runPlusVibeSync(range: RangeKey, requestedClientId?: number) {
  await ensureDatabase();

  const clients = requestedClientId
    ? await sql`SELECT id,name,campaign_match_keyword FROM clients WHERE id=${requestedClientId} AND status='active'`
    : await sql`SELECT id,name,campaign_match_keyword FROM clients WHERE status='active'`;
  const client = clients.find(row => Number(row.id) === 646 && /^brand\s*revup$/i.test(row.name));
  if (!client) throw new Error("No PlusVibe mapping for this client");
  const workspaces = rowsOf(await plusvibe("/authenticate"), ["workspaces"]);
  const dates = rangeDates(range);
  let matched = 0, opportunities = 0;
  for (const workspace of workspaces) {
    const workspaceId = String(workspace._id ?? workspace.id ?? "");
    if (!workspaceId) continue;
    const campaigns: Json[] = [];
    for (let skip = 0; ; skip += 100) {
      const query = new URLSearchParams({ workspace_id: workspaceId, campaign_type: "all", skip: String(skip), limit: "100" });
      const page = rowsOf(await plusvibe(`/campaign/list-all?${query}`), ["data", "campaigns"]);
      campaigns.push(...page);
      if (page.length < 100) break;
    }
    const statsQuery = new URLSearchParams({ workspace_id: workspaceId, ...(dates.start ? { start_date: dates.start, end_date: dates.end! } : {}) });
    const stats = rowsOf(await plusvibe(`/analytics/campaign/stats?${statsQuery}`));
    const statsById = new Map(stats.map(row => [String(row._id ?? row.id ?? ""), row]));
    const campaignLinks = new Map<string, { clientId: number; campaignId: number }>();
    for (const campaign of campaigns) {
      const name = String(campaign.camp_name ?? campaign.name ?? ""), normalized = name.toLowerCase();
      if (!/^brand\s*revup\s*[-–—]/.test(normalized)) continue;
      const externalId = String(campaign.id ?? campaign._id ?? ""), metric = statsById.get(externalId) ?? {};
      const metadata: Record<string, string | number | null> = {
        lead_count: Number(campaign.lead_count ?? 0), status: campaign.status == null ? null : String(campaign.status), [`people_contacted_${range}`]: Number(metric.lead_contacted_count ?? 0),
        [`emails_sent_${range}`]: Number(metric.sent_count ?? 0), [`uncontacted_leads_${range}`]: Math.max(0, Number(campaign.lead_count ?? 0) - Number(campaign.lead_contacted_count ?? 0)),
        [`replies_${range}`]: Number(metric.replied_count ?? 0), [`positive_replies_${range}`]: Number(metric.positive_reply_count ?? 0), plusvibe_workspace_id: workspaceId,
      };
      const [saved] = await sql`INSERT INTO campaigns(provider,external_id,name,metadata_json) VALUES ('plusvibe',${externalId},${name},${sql.json(metadata)}) ON CONFLICT(provider,external_id) DO UPDATE SET name=EXCLUDED.name,metadata_json=campaigns.metadata_json||EXCLUDED.metadata_json RETURNING id`;
      await sql`INSERT INTO client_campaigns(client_id,campaign_id,matched_by) VALUES (${client.id},${saved.id},'plusvibe:campaign-name') ON CONFLICT DO NOTHING`;
      campaignLinks.set(externalId, { clientId: Number(client.id), campaignId: Number(saved.id) });
      matched++;
    }
    if (range !== "30d" || campaignLinks.size === 0) continue;
    const threadGroups = await Promise.all(POSITIVE_LABELS.map(label => allThreads(workspaceId, label)));
    const uniqueThreads = new Map<string, Json>();
    for (const thread of threadGroups.flat()) uniqueThreads.set(String(thread.thread_id ?? (thread.latest_message as Json | undefined)?.id ?? thread.lead), thread);
    for (const thread of uniqueThreads.values()) {
      const link = campaignLinks.get(String(thread.campaign_id ?? ""));
      if (link && await saveOpportunity(link.clientId, link.campaignId, workspaceId, thread)) opportunities++;
    }
  }
  if (!matched) throw new Error("No Brand RevUp campaigns matched");
  return { ok: true, provider: "plusvibe", range, campaigns: matched, opportunities };
}

const state = globalThis as unknown as { plusVibeSyncs?: Map<string, { at: number; promise: ReturnType<typeof runPlusVibeSync> }> };
state.plusVibeSyncs ??= new Map();
export function syncPlusVibe(range: RangeKey = "30d", requestedClientId?: number, force = false) {
  const key = `${requestedClientId ?? "all"}:${range}`, existing = state.plusVibeSyncs!.get(key);
  if (!force && existing && Date.now() - existing.at < 5 * 60_000) return existing.promise;
  const promise = runPlusVibeSync(range, requestedClientId).catch(error => { state.plusVibeSyncs!.delete(key); throw error; });
  state.plusVibeSyncs!.set(key, { at: Date.now(), promise });
  return promise;
}
