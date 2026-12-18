"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
type Prospect = {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    title: string;
    source: string;
    status: string;
    pipeline_tag: string;
    owner_id: number | null;
    owner_name: string | null;
    owner_initials: string | null;
    company_name: string | null;
    company_domain: string | null;
    campaign_name: string | null;
    reply_category: string | null;
    next_action: string | null;
    deadline_at: string | null;
    close_url: string | null;
    reply_count: number;
    meeting_count: number;
    deal_value_cents: number;
    meeting_booked_at: string | null;
    showed_at: string | null;
    expected_close_date: string | null;
    closed_at: string | null;
};
type Reply = {
    id: number;
    prospect_id: number;
    body: string;
    received_at: string;
    first_name: string;
    last_name: string;
    title: string;
    deadline_at: string;
    next_action: string;
    close_url: string | null;
    owner_name: string | null;
    owner_initials: string | null;
    company_name: string;
    company_domain: string;
    campaign_name: string;
};
type Meeting = {
    id: number;
    prospect_id: number;
    title: string;
    starts_at: string;
    status: string;
    first_name: string;
    last_name: string;
    company_name: string;
    owner_name: string;
    booking_url: string | null;
};
type SyncError = {
    id: number;
    provider: string;
    operation: string;
    attempts: number;
    last_error: string;
    updated_at: string;
};
type OperationTask = {
    id: number;
    title: string;
    priority: string;
    status: string;
    due_at: string | null;
    created_at: string;
};
type PriorityItem = {
    id: number;
    title: string;
    status: string;
    week_start: string;
    day_bucket: string;
    position: number;
};
type PriorityData = { week: string; items: PriorityItem[]; weeks: string[] };
type Data = {
    prospects: Prospect[];
    replies: Reply[];
    meetings: Meeting[];
    errors: SyncError[];
    tasks: OperationTask[];
    demoMode: boolean;
};
type ListStep = {
    id: number;
    step_key: string;
    status: string;
    input_count: number;
    output_count: number;
    api_calls: number;
    loss_reasons_json: Record<string, number>;
};
type ListJob = {
    id: number;
    name: string;
    client_name: string;
    broad_icp: string;
    target_titles: string[];
    desired_count: number;
    exclusions: string[];
    status: string;
    metrics_json: Record<string, number>;
    steps: ListStep[] | null;
    export: {
        destination: string;
        contact_count: number;
        status: string;
        metadata_json: Record<string, unknown>;
    } | null;
};
type ImportBatch = {
    id: number;
    external_batch_key: string;
    label: string;
    source: string;
    status: string;
    received_count: number;
    committed_count: number;
    counts_json: Record<string, number>;
    created_at: string;
};
type ClientWorkspace = {
    id: number;
    name: string;
    status: string;
    companies: number;
    contacts: number;
    segments: number;
};
type TamData = {
    client: {
        id: number;
        name: string;
    };
    counts: {
        companies: number;
        contacts: number;
        ready: number;
        need_email: number;
        need_verification: number;
        contacted: number;
        held: number;
    };
    jobs: ListJob[];
    batches: Array<{
        id: number;
        provider: string;
        label: string;
        raw_count: number;
        created_at: string;
    }>;
    segments: Array<{
        id: number;
        name: string;
        company_count: number;
    }>;
    imports: ImportBatch[];
    demoMode: boolean;
};
type CampaignMetric = {
    id: number;
    name: string;
    external_id: string;
    provider: string;
    status: string | null;
    contacted: number;
    emails_sent: number;
    lead_count?: number | null;
    uncontacted: number;
    replies: number;
    positive_replies: number;
    opportunities: number;
    booked: number;
    completed: number;
    closed_won: number;
    revenue_cents: number;
};
type AnalyticsData = {
    client: {
        id: number;
        name: string;
    };
    range: string;
    analyticsComplete: boolean;
    totals: {
        peopleContacted: number;
        emailsSent: number;
        uncontactedLeads: number;
        replies: number;
        positiveReplies: number;
        opportunities: number;
        meetingsBooked: number;
        meetingsCompleted: number;
        closedWon: number;
        revenueCents: number;
    };
    comparison: Record<string, number>;
    ratios: {
        positiveReply: number | null;
        meeting: number | null;
    };
    campaigns: CampaignMetric[];
    activity: Array<{
        date: string;
        emails_sent: number;
        replies: number;
    }>;
    inbox: Array<{
        id: number;
        prospect_id: number;
        body: string;
        sentiment: string;
        reply_category: string;
        received_at: string;
        first_name: string;
        last_name: string;
        email: string;
        title: string | null;
        status: string | null;
        pipeline_tag: string | null;
        owner_id: number | null;
        owner_name: string | null;
        owner_initials: string | null;
        next_action: string | null;
        deadline_at: string | null;
        close_url: string | null;
        deal_value_cents: number | null;
        meeting_booked_at: string | null;
        showed_at: string | null;
        expected_close_date: string | null;
        closed_at: string | null;
        company_name: string | null;
        company_domain: string | null;
        campaign_name: string;
        linkedin_url: string | null;
        phone_number: string | null;
        conversation: Array<{
            id: number;
            direction: 'inbound' | 'outbound';
            sender_name: string;
            sender_email: string | null;
            body: string;
            sent_at: string;
        }>;
    }>;
};
type ReportHistory = {
    id: number;
    token: string;
    range_key: string;
    created_at: string;
    client_name: string;
    url: string;
};
const EMPTY: Data = { prospects: [], replies: [], meetings: [], errors: [], tasks: [], demoMode: true };
const initials = (a?: string, b?: string) => `${a?.[0] ?? ""}${b?.[0] ?? ""}`.toUpperCase();
const rel = (date?: string) => { if (!date)
    return "No deadline"; const ms = new Date(date).getTime() - Date.now(); const h = Math.abs(ms) / 36e5; if (ms < 0)
    return h < 1 ? `${Math.ceil(h * 60)}m overdue` : `${Math.ceil(h)}h overdue`; return h < 1 ? `Due in ${Math.ceil(h * 60)}m` : `Due in ${Math.ceil(h)}h`; };
const time = (date: string) => new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(date));
const preview = (body: string) => { const cleaned = body.replace(/\[[^\]]+\]/g, "").replace(/\s+/g, " ").trim(); const signature = cleaned.search(/\b(all the best|best regards|kind regards|please read our privacy|sales director|book a meeting with me)\b/i); const message = signature > 60 ? cleaned.slice(0, signature).trim() : cleaned; return message.length > 240 ? `${message.slice(0, 237).trim()}…` : message; };
const paragraphs = (body: string) => body.replace(/\r/g, "").replace(/([.!?])\s+(?=[A-Z])/g, "$1\n\n").replace(/\s+(?=(If your request|For anything else|Otherwise,|All the best|Best regards|Kind regards|Please read our privacy|CPL One Cambridge|St Albans))/gi, "\n\n").split(/\n\s*\n/).map(part => part.replace(/\s+/g, " ").trim()).filter(Boolean);
const cleanDisplayedEmail = (body: string, direction: 'inbound' | 'outbound') => {
    let cleaned = body.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/@media\s+only\s+screen[\s\S]*?img\s*\{[^}]*\}/gi, '').replace(/pre\s*\{[^}]*\}\s*img\s*\{[^}]*\}/gi, '').replace(/&nbsp;|&#160;/gi, ' ').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'").replace(/<([\w.+-]+@[\w.-]+\.[A-Za-z]{2,})>/g, '$1').trim();
    if (direction === 'inbound') cleaned = cleaned.split(/(?:[-–—\s]*Original Message[-–—\s]*|\nOn\s.+?(?:wrote:|<[^>]+>|\b(?:AM|PM)\b)[\s\S]*)/i)[0].replace(/^\s*>+\s?/gm, '').trim();
    return cleaned;
};
const hydrateOpportunitiesFromInbox = (current: Data, inbox: AnalyticsData["inbox"]): Data => {
    const existing = new Map(current.prospects.map(prospect => [prospect.id, prospect])), prospects = new Map<number, Prospect>();
    for (const row of inbox) {
        if (prospects.has(row.prospect_id))
            continue;
        const saved = existing.get(row.prospect_id);
        prospects.set(row.prospect_id, { id: row.prospect_id, first_name: row.first_name ?? "", last_name: row.last_name ?? "", email: row.email ?? "", title: row.title ?? "", source: "smartlead", status: row.status ?? "action_due", pipeline_tag: row.pipeline_tag ?? "opportunity", owner_id: row.owner_id ?? null, owner_name: row.owner_name ?? null, owner_initials: row.owner_initials ?? null, company_name: row.company_name ?? null, company_domain: row.company_domain ?? null, campaign_name: row.campaign_name ?? null, reply_category: row.reply_category ?? null, next_action: row.next_action ?? "Reply to opportunity", deadline_at: row.deadline_at ?? row.received_at, close_url: row.close_url ?? null, reply_count: saved?.reply_count ?? 1, meeting_count: saved?.meeting_count ?? 0, deal_value_cents: Number(row.deal_value_cents ?? saved?.deal_value_cents ?? 0), meeting_booked_at: row.meeting_booked_at ?? saved?.meeting_booked_at ?? null, showed_at: row.showed_at ?? saved?.showed_at ?? null, expected_close_date: row.expected_close_date ?? saved?.expected_close_date ?? null, closed_at: row.closed_at ?? saved?.closed_at ?? null });
    }
    const replies: Reply[] = inbox.filter(row => ['action_due', 'replied_positive', 'opportunity', 'new'].includes(row.status ?? 'action_due')).map(row => ({ id: row.id, prospect_id: row.prospect_id, body: row.body ?? "", received_at: row.received_at, first_name: row.first_name ?? "", last_name: row.last_name ?? "", title: row.title ?? "", deadline_at: row.deadline_at ?? row.received_at, next_action: row.next_action ?? "Reply to opportunity", close_url: row.close_url ?? null, owner_name: row.owner_name ?? null, owner_initials: row.owner_initials ?? null, company_name: row.company_name ?? "", company_domain: row.company_domain ?? "", campaign_name: row.campaign_name ?? "" }));
    return { ...current, prospects: [...prospects.values()], replies };
};
export default function Dashboard() {
    const [data, setData] = useState<Data>(EMPTY), [tam, setTam] = useState<TamData | null>(null), [analytics, setAnalytics] = useState<AnalyticsData | null>(null), [range, setRange] = useState('30d'), [clients, setClients] = useState<ClientWorkspace[]>([]), [clientId, setClientId] = useState<number>(0), [canManage, setCanManage] = useState(false), [newCredential, setNewCredential] = useState<{
        name: string;
        apiKey: string;
    } | null>(null), [tab, setTab] = useState("dashboard"), [selected, setSelected] = useState<number | null>(null), [loading, setLoading] = useState(true), [toast, setToast] = useState("");
    useEffect(() => { if (!toast)
        return; const timer = window.setTimeout(() => setToast(""), 5000); return () => window.clearTimeout(timer); }, [toast]);
    const currentAnalyticsView = useRef<{
        clientId: number;
        range: string;
    }>({ clientId: 0, range: "30d" });
    const opportunityImports = useRef(new Set<number>());
    const load = useCallback(async (id = clientId) => { if (!id)
        return; const r = await fetch(`/api/dashboard?clientId=${id}`); if (r.ok)
        setData(await r.json()); setLoading(false); }, [clientId]);
    useEffect(() => { if (clientId)
        load(clientId); }, [clientId, load]);
    useEffect(() => {
        async function loadWorkspaces() {
            const response = await fetch('/api/clients');
            if (!response.ok) return;
            const result = await response.json() as {
                clients: ClientWorkspace[];
                canManage: boolean;
            };
            // PostgreSQL bigint IDs arrive as strings, but the workspace selector uses numbers.
            const workspaces = result.clients.map(client => ({ ...client, id: Number(client.id) }));
            setClients(workspaces);
            setCanManage(Boolean(result.canManage));
            const remembered = Number(localStorage.getItem('venlutoClientId'));
            setClientId(workspaces.find(client => client.id === remembered)?.id ?? workspaces[0]?.id ?? 0);
        }
        void loadWorkspaces();
    }, []);
    const opportunityData = useMemo(() => analytics ? hydrateOpportunitiesFromInbox(data, analytics.inbox) : data, [data, analytics]);
    const isVenluto = canManage && clients.find(c => c.id === clientId)?.name.toLowerCase() === 'venluto';
    const overdue = useMemo(() => opportunityData.prospects.filter(p => p.deadline_at && new Date(p.deadline_at) < new Date() && p.status === 'action_due'), [opportunityData]);
    const upcoming = useMemo(() => data.meetings.filter(m => new Date(m.starts_at) > new Date()).slice(0, 5), [data]);
    const prospect = opportunityData.prospects.find(p => p.id === selected), prospectReply = opportunityData.replies.find(r => r.prospect_id === selected), selectedInbox = analytics?.inbox.find(r => r.prospect_id === selected), prospectMeetings = data.meetings.filter(m => m.prospect_id === selected);
    const refreshLeadConversation = useCallback(async (id: number) => { const response = await fetch(`/api/conversation?clientId=${clientId}&prospectId=${id}&fresh=${Date.now()}`, { cache: 'no-store' }); if (!response.ok) return; const result = await response.json() as { messages?: AnalyticsData['inbox'][number]['conversation'] }; if (result.messages?.length) setAnalytics(current => current ? { ...current, inbox: current.inbox.map(row => row.prospect_id === id ? { ...row, conversation: result.messages! } : row) } : current); }, [clientId]);
    async function openLead(id: number) { setSelected(id); await refreshLeadConversation(id); }
    useEffect(() => { if (!selected) return; const timer = window.setInterval(() => { void refreshLeadConversation(selected); }, 30_000); return () => window.clearInterval(timer); }, [selected, refreshLeadConversation]);
    useEffect(() => {
        if (tab !== 'inbox' || !analytics?.inbox.length) return;
        let cancelled = false;
        const refreshInbox = async () => {
            const ids = [...new Set(analytics.inbox.map(reply => reply.prospect_id))];
            for (let index = 0; index < ids.length && !cancelled; index += 4)
                await Promise.all(ids.slice(index, index + 4).map(refreshLeadConversation));
        };
        void refreshInbox();
        const timer = window.setInterval(() => { void refreshInbox(); }, 120_000);
        return () => { cancelled = true; window.clearInterval(timer); };
    }, [tab, clientId, analytics?.inbox.length, refreshLeadConversation]);
    async function assign(id: number) { await fetch("/api/dashboard", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId, prospectId: id, ownerId: 1, status: "action_due" }) }); setToast("Assigned to Vlad"); await load(); }
    async function act(id: number, action: "handled" | "snooze" | "not_relevant") { const r = await fetch("/api/dashboard", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId, prospectId: id, action }) }); if (!r.ok) {
        setToast("Could not update this task");
        return;
    } const status = action === "handled" ? "handled" : action === "not_relevant" ? "not_relevant" : "action_due", deadline = action === "snooze" ? new Date(Date.now() + 86400000).toISOString() : null; setData(current => ({ ...current, prospects: current.prospects.map(p => p.id === id ? { ...p, status, deadline_at: deadline } : p), replies: current.replies.filter(reply => reply.prospect_id !== id) })); setAnalytics(current => current ? { ...current, inbox: current.inbox.map(row => row.prospect_id === id ? { ...row, status, deadline_at: deadline } : row) } : current); setSelected(null); setToast(action === "handled" ? "Reply marked handled" : action === "snooze" ? "Snoozed until tomorrow" : "Removed from Today as not relevant"); void Promise.all([load(clientId), loadAnalytics(clientId, range)]); }
    async function retry(id: number) { const r = await fetch("/api/sync/retry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: id }) }); const result = await r.json(); setToast(result.message ?? "Retry queued"); await load(); }
    async function dismissError(id: number) { const r = await fetch("/api/sync/retry", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: id }) }); const result = await r.json(); setToast(result.message ?? "Failure dismissed"); await load(); }
    async function moveProspect(id: number, pipelineTag: string) { const before = data; setData(current => ({ ...current, prospects: current.prospects.map(p => p.id === id ? { ...p, pipeline_tag: pipelineTag } : p) })); const r = await fetch("/api/dashboard", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId, prospectId: id, pipelineTag }) }); const result = await r.json().catch(() => ({ error: `Save failed with HTTP ${r.status}` })); const savedTag = result.pipelineTag ?? result.prospect?.pipeline_tag; if (r.ok && savedTag === pipelineTag) {
        setToast("Opportunity tag saved");
        await Promise.all([load(clientId), loadAnalytics(clientId, range)]);
    }
    else {
        setData(before);
        setToast(result.detail ?? result.error ?? `Could not save opportunity tag (HTTP ${r.status})`);
    } }
    async function saveDeal(id: number, value: number, meetingBookedAt: string, showedAt: string, expectedCloseDate: string) { const dealValueCents = Math.max(0, Math.round(value * 100)); const r = await fetch('/api/dashboard', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId, prospectId: id, dealValueCents, meetingBookedAt: meetingBookedAt || null, showedAt: showedAt || null, expectedCloseDate: expectedCloseDate || null }) }); const result = await r.json().catch(() => ({})); if (!r.ok || !result.prospect) {
        setToast(result.error ?? 'Could not save funnel details');
        return false;
    } await Promise.all([load(clientId), loadAnalytics(clientId, range)]); setToast('Funnel dates and New MRR saved'); return true; }
    async function createTask(title: string) { const r = await fetch('/api/dashboard', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId, title }) }); if (r.ok) {
        setToast('Task created');
        await load();
    }
    else
        setToast('Could not create task'); }
    async function toggleTask(id: number, status: string) { await fetch('/api/dashboard', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId, taskId: id, taskStatus: status === 'done' ? 'open' : 'done' }) }); await load(); }
    async function loadTam(id = clientId) { if (!id)
        return; setLoading(true); const r = await fetch(`/api/lists?clientId=${id}`); if (r.ok)
        setTam(await r.json()); setLoading(false); }
    useEffect(() => { currentAnalyticsView.current = { clientId, range }; }, [clientId, range]);
    async function loadAnalytics(id = clientId, nextRange = range) { if (!id)
        return; const r = await fetch(`/api/analytics?clientId=${id}&range=${nextRange}`, { cache: "no-store" }); if (r.ok) {
        const next = await r.json() as AnalyticsData;
        if (currentAnalyticsView.current.clientId === id && currentAnalyticsView.current.range === nextRange) {
            setAnalytics(next);
            setData(current => hydrateOpportunitiesFromInbox(current, next.inbox));
        }
    } }
    useEffect(() => { if (clientId)
        void loadAnalytics(clientId, range); }, [clientId, range]);
    useEffect(() => { if (!clientId || opportunityImports.current.has(clientId))
        return; opportunityImports.current.add(clientId); void fetch(`/api/integrations/smartlead/opportunities?clientId=${clientId}`, { method: 'POST' }).then(async (response) => { if (response.ok) {
        await load(clientId);
        await loadAnalytics(clientId, range);
    } }); }, [clientId, load, range]);
    useEffect(() => { if (!clientId)
        return; const timer = window.setInterval(() => { void loadAnalytics(clientId, range); }, 60_000); return () => window.clearInterval(timer); }, [clientId, range]);
    useEffect(() => { if (!clientId || tab !== 'inbox') return; let active = true; const refreshThreads = async () => { const response = await fetch(`/api/integrations/smartlead/opportunities?clientId=${clientId}&fresh=${Date.now()}`, { method: 'POST', cache: 'no-store' }); if (active && response.ok) await loadAnalytics(clientId, range); }; void refreshThreads(); const timer = window.setInterval(() => { void refreshThreads(); }, 120_000); return () => { active = false; window.clearInterval(timer); }; }, [clientId, tab, range]);
    async function openLists() { setTab('lists'); if (!tam || tam.client.id !== clientId)
        await loadTam(); }
    async function changeClient(id: number) { const nextIsVenluto = clients.find(c => c.id === id)?.name.toLowerCase() === 'venluto'; if (tab === 'priorities' && !nextIsVenluto) setTab('dashboard'); setClientId(id); localStorage.setItem('venlutoClientId', String(id)); setTam(null); setAnalytics(null); if (tab === 'lists')
        await loadTam(id); }
    async function createClient() { const name = window.prompt('Client workspace name (example: Celadonsoft)'); if (!name?.trim())
        return; const email = window.prompt(`${name} login email`); if (!email?.trim())
        return; const password = window.prompt('Temporary password (minimum 10 characters)'); if (!password)
        return; const r = await fetch('/api/clients', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, email, password }) }), result = await r.json(); if (!r.ok) {
        setToast(result.error ?? 'Could not create workspace');
        return;
    } const next = { ...result.client, id: Number(result.client.id), companies: 0, contacts: 0, segments: 0 } as ClientWorkspace; setClients(current => [...current, next]); await changeClient(next.id); setNewCredential({ name: `${next.name} · ${result.loginEmail}`, apiKey: result.apiKey }); setTab('lists'); }
    async function signOut() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.assign('/login'); }
    async function rotateClientKey() { const client = clients.find(c => c.id === clientId); if (!client || !window.confirm(`Rotate the Claude TAM API key for ${client.name}? The old key will stop working immediately.`))
        return; const r = await fetch('/api/clients', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId, action: 'rotate_api_key' }) }), result = await r.json(); if (!r.ok) {
        setToast(result.error ?? 'Could not rotate API key');
        return;
    } setNewCredential({ name: `${client.name} · rotated key`, apiKey: result.apiKey }); }
    async function setClientKey(apiKey: string) { const client = clients.find(c => c.id === clientId), value = apiKey.trim(); if (!client || !value)
        return false; const r = await fetch('/api/clients', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId, action: 'set_api_key', apiKey: value }) }), result = await r.json(); setToast(r.ok ? (result.message ?? 'TAM API key saved securely') : result.error ?? 'Could not save TAM API key'); return r.ok; }
    return <main className="shell"><aside className="sidebar"><div className="brand"><span className="brandMark" aria-label="Venluto">V</span><span>Venluto <b>OS</b></span></div><nav>
  <button data-label="Dashboard" aria-label="Dashboard" className={tab === 'dashboard' ? 'navActive' : ''} onClick={() => setTab('dashboard')}><span>⌂</span><b>Dashboard</b></button>
  {canManage && <button data-label="Client reports" aria-label="Client reports" className={tab === 'reports' ? 'navActive' : ''} onClick={() => setTab('reports')}><span>◈</span><b>Client Reports</b></button>}
  {isVenluto && <button data-label="Priorities" aria-label="Priorities" className={tab === 'priorities' ? 'navActive' : ''} onClick={() => setTab('priorities')}><span>★</span><b>Priorities</b></button>}
  <button data-label="TAM & Segments" aria-label="TAM & Segments" className={tab === 'lists' ? 'navActive' : ''} onClick={openLists}><span>▦</span><b>TAM & Segments</b></button>
  <button data-label="Playbooks" aria-label="Playbooks" className={tab === 'playbooks' ? 'navActive' : ''} onClick={() => setTab('playbooks')}><span>▤</span><b>Playbooks</b></button>
  <button data-label="Tasks" aria-label="Tasks" className={tab === 'today' ? 'navActive' : ''} onClick={() => setTab('today')}><span>✓</span><b>Tasks</b>{overdue.length > 0 && <i>{overdue.length}</i>}</button>
  <button data-label="Email campaigns" aria-label="Email campaigns" className={tab === 'campaigns' ? 'navActive' : ''} onClick={() => { setRange('all'); setTab('campaigns'); }}><span>✉</span><b>Email campaigns</b></button>
  <button data-label="Positive replies" aria-label="Positive replies" className={tab === 'inbox' ? 'navActive' : ''} onClick={() => setTab('inbox')}><span>◉</span><b>Replies / Inbox</b>{analytics?.inbox.length ? <i>{analytics.inbox.length}</i> : null}</button>
  <button data-label="Leads & CRM" aria-label="Leads & CRM" className={tab === 'prospects' ? 'navActive' : ''} onClick={() => setTab('prospects')}><span>◫</span><b>Leads & CRM</b></button>
  <button data-label="Integrations" aria-label="Integrations" className={tab === 'integrations' ? 'navActive' : ''} onClick={() => setTab('integrations')}><span>↻</span><b>Integrations</b>{data.errors.length > 0 && <i className="danger">{data.errors.length}</i>}</button>
  </nav><div className="workspace"><span className="brandMark" role="img" aria-label="Venluto" style={{ width: 48, height: 48, borderRadius: 15, fontSize: 28, flexShrink: 0 }}>V</span><div><strong>{clients.find(c => c.id === clientId)?.name ?? 'Venluto'}</strong><small>Client workspace</small></div><button className="signOut" data-label="Sign out" aria-label="Sign out" title="Sign out" onClick={signOut}>⇥</button></div></aside><section className="content"><header className={tab === 'reports' ? 'reportAppHeader' : ''}><div><p className="eyebrow">{clients.find(c => c.id === clientId)?.name ?? 'VENLUTO'} · CLIENT PORTAL</p><h1>{tab === 'dashboard' ? 'Overview' : tab === 'reports' ? 'Client Reports' : tab === 'priorities' ? 'Weekly priorities' : tab === 'today' ? 'Overdue replies' : tab === 'prospects' ? 'Leads & CRM' : tab === 'lists' ? 'TAM map & segments' : tab === 'campaigns' ? 'Email campaigns' : tab === 'inbox' ? 'Replies inbox' : tab === 'playbooks' ? 'Playbooks, templates & roadmap' : 'Integration health'}</h1><p className="subhead">{tab === 'dashboard' ? "Campaign performance, pipeline outcomes and movement against the previous period." : tab === 'reports' ? "Turn live campaign and pipeline data into a clear client-ready growth report." : tab === 'priorities' ? "Keep the Top 2 visible, plan each day and preserve a permanent weekly history." : tab === 'today' ? "Positive opportunities that still need our reply." : tab === 'prospects' ? `Every ${clients.find(c => c.id === clientId)?.name ?? 'client'} opportunity, attributed to its Smartlead campaign.` : tab === 'lists' ? "Map the total market and preserve reusable audience segments." : tab === 'campaigns' ? "Smartlead campaign results matched to this client workspace." : tab === 'inbox' ? "Your positive campaign replies, ready to review and move forward." : tab === 'playbooks' ? "The guides, offers and operating documentation your team uses." : "Webhook ingestion, sync attempts and safe retries."}</p></div><div className="portalHeader">{canManage ? <select value={clientId} onChange={e => changeClient(Number(e.target.value))}>{clients.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select> : <strong>{clients.find(c => c.id === clientId)?.name}</strong>}<button className="demoBadge"><span></span>Live mode</button></div></header>{loading ? <div className="loadingExperience"><div className="loaderOrbit"><span><img src="/venluto-brain-3d.png" alt=""/></span><i></i></div><strong>Loading Venluto OS</strong><small>Syncing your workspace in real time…</small></div> : tab === 'dashboard' ? <Overview analytics={analytics} range={range} setRange={setRange}/> : tab === 'reports' && canManage ? <ClientReport analytics={analytics} clients={clients} clientId={clientId} range={range} changeClient={changeClient} setRange={setRange}/> : tab === 'priorities' && isVenluto ? <Priorities/> : tab === 'today' ? <Today data={opportunityData} overdue={overdue} open={openLead} act={act}/> : tab === 'prospects' ? <Prospects items={opportunityData.prospects} open={openLead} move={moveProspect}/> : tab === 'lists' ? <ListBuilder data={tam} clients={clients} clientId={clientId} changeClient={changeClient} createClient={createClient} canManage={canManage} rotateClientKey={rotateClientKey} setClientKey={setClientKey}/> : tab === 'campaigns' ? <Campaigns analytics={analytics}/> : tab === 'inbox' ? <Inbox analytics={analytics} open={openLead}/> : tab === 'playbooks' ? <Playbooks clientId={clientId}/> : <Integrations errors={data.errors} retry={retry} dismiss={dismissError}/>}</section>
 {selected && prospect && <div className="drawerBackdrop" onClick={() => setSelected(null)}><aside className="drawer" onClick={e => e.stopPropagation()}><button className="drawerClose" onClick={() => setSelected(null)}>×</button><div className="detailHead"><div className="personAvatar coral">{initials(prospect.first_name, prospect.last_name)}</div><div><h2>{prospect.first_name} {prospect.last_name}</h2><p>{prospect.title} at {prospect.company_name}</p></div></div><div className="statusPill">{(prospect.pipeline_tag || 'opportunity').replaceAll('_', ' ')}</div>{selectedInbox && (selectedInbox.linkedin_url || selectedInbox.phone_number) && <div className="leadContactActions">{selectedInbox.linkedin_url && <a className="linkedin" href={selectedInbox.linkedin_url} target="_blank" rel="noreferrer"><i>in</i> LinkedIn</a>}{selectedInbox.phone_number && <a className="whatsapp" href={`https://wa.me/${selectedInbox.phone_number}`} target="_blank" rel="noreferrer"><i>◔</i> WhatsApp</a>}</div>}<label className="stageControl"><span>OPPORTUNITY TAG</span><select value={prospect.pipeline_tag || 'opportunity'} onChange={e => moveProspect(prospect.id, e.target.value)}><option value="opportunity">Opportunity</option><option value="meeting_booked">Meeting booked</option><option value="showed">Showed up</option><option value="closed_won">Closed won</option></select></label><dl><div><dt>Email</dt><dd>{prospect.email}</dd></div><div><dt>Smartlead campaign</dt><dd>{prospect.campaign_name ?? '—'}</dd></div><div><dt>Smartlead category</dt><dd>{prospect.reply_category ?? '—'}</dd></div><div><dt>Owner</dt><dd>{prospect.owner_name ?? 'Unassigned'}</dd></div><div><dt>Next action</dt><dd>{prospect.next_action ?? '—'}</dd></div><div><dt>Deadline</dt><dd>{rel(prospect.deadline_at ?? undefined)}</dd></div></dl><DealEditor prospect={prospect} save={saveDeal}/>{prospectReply && <section className="detailSection"><h3>Conversation</h3><ConversationTimeline reply={selectedInbox ?? null}/><small>{prospectReply.campaign_name}</small></section>}{prospectMeetings.length > 0 && <section className="detailSection"><h3>Meetings</h3>{prospectMeetings.map(m => <p key={m.id}>{new Date(m.starts_at).toLocaleString()} · {m.status}</p>)}</section>}<div className="detailActions"><button onClick={() => act(prospect.id, "handled")}>✓ Mark handled</button><button className="secondary" onClick={() => act(prospect.id, "snooze")}>Snooze 1 day</button><button className="quietDanger" onClick={() => act(prospect.id, "not_relevant")}>Not relevant / OOO</button>{clients.find(c => c.id === clientId)?.name.toLowerCase() === 'venluto' && prospect.close_url && <a href={prospect.close_url} target="_blank" rel="noreferrer">Open in Close ↗</a>}</div></aside></div>}{newCredential && <div className="credentialBackdrop"><section className="credentialCard"><span>CLIENT WORKSPACE CREATED</span><h2>{newCredential.name}</h2><p>Copy this Claude API key now. For security, Venluto OS will not show it again.</p><code>{newCredential.apiKey}</code><button onClick={async () => { await navigator.clipboard.writeText(newCredential.apiKey); setToast('API key copied'); }}>Copy API key</button><button className="credentialDone" onClick={() => setNewCredential(null)}>I saved it</button></section></div>}{toast && <button className="toast" onClick={() => setToast('')}>{toast}<span>×</span></button>}</main>;
}
function Priorities() {
    const buckets = ["top", "monday", "tuesday", "wednesday", "thursday", "friday"] as const;
    const labels: Record<string, string> = { top: "Top 2 priorities", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday" };
    const [data, setData] = useState<PriorityData | null>(null), [drafts, setDrafts] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false), [error, setError] = useState("");
    const load = useCallback(async (week?: string) => { setBusy(true); setError(""); const response = await fetch(`/api/priorities${week ? `?week=${week}` : ""}`, { cache: "no-store" }); if (response.ok) setData(await response.json()); else setError("Could not load priorities."); setBusy(false); }, []);
    useEffect(() => { void load(); }, [load]);
    async function add(bucket: string) { const title = drafts[bucket]?.trim(); if (!title || !data) return; setError(""); const response = await fetch("/api/priorities", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, week: data.week, bucket }) }); const result = await response.json().catch(() => ({})); if (!response.ok) { setError(result.error ?? "Could not save priority."); return; } setDrafts(current => ({ ...current, [bucket]: "" })); await load(data.week); }
    async function toggle(item: PriorityItem) { await fetch("/api/priorities", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: item.id, status: item.status === "done" ? "open" : "done" }) }); await load(data?.week); }
    async function remove(id: number) { if (!window.confirm("Remove this priority from the week?")) return; await fetch("/api/priorities", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }); await load(data?.week); }
    const range = data ? (() => { const start = new Date(`${data.week}T12:00:00`), end = new Date(start); end.setDate(start.getDate() + 4); const sameMonth = start.getMonth() === end.getMonth(); return `${start.toLocaleDateString(undefined, { day: "numeric", month: "short" })} – ${end.toLocaleDateString(undefined, { day: "numeric", month: sameMonth ? undefined : "short", year: "numeric" })}`; })() : "";
    const weekOptions = data ? [...new Set([data.week, ...data.weeks])].sort().reverse() : [];
    const list = (bucket: string) => data?.items.filter(item => item.day_bucket === bucket) ?? [];
    const editor = (bucket: string) => <form className="priorityAdd" onSubmit={event => { event.preventDefault(); void add(bucket); }}><input value={drafts[bucket] ?? ""} onChange={event => setDrafts(current => ({ ...current, [bucket]: event.target.value }))} placeholder={bucket === "top" ? "Add one of this week's two outcomes…" : `Add ${labels[bucket].toLowerCase()} task…`}/><button disabled={!drafts[bucket]?.trim()}>+</button></form>;
    const cards = (bucket: string) => <div className="priorityItems">{list(bucket).map(item => <article className={item.status === "done" ? "done" : ""} key={item.id}><button className="priorityCheck" onClick={() => void toggle(item)} aria-label={item.status === "done" ? "Reopen priority" : "Complete priority"}>{item.status === "done" ? "✓" : ""}</button><span>{item.title}</span><button className="priorityDelete" onClick={() => void remove(item.id)} aria-label="Delete priority">×</button></article>)}{!list(bucket).length && <small className="priorityEmpty">Nothing planned yet.</small>}</div>;
    return <div className="prioritiesBoard"><section className="prioritiesHero"><div><span>VENLUTO INTERNAL · WEEKLY MEMORY</span><h2>Weekly priorities {range}</h2><p>Choose the two outcomes that matter most, then place the supporting work into the right day.</p></div><label><span>HISTORY</span><select value={data?.week ?? ""} onChange={event => void load(event.target.value)} disabled={!data}>{weekOptions.map(week => <option value={week} key={week}>{new Date(`${week}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</option>)}</select></label></section>{error && <div className="priorityError">{error}</div>}{busy && !data ? <div className="priorityLoading">Loading priorities…</div> : <><section className="topPriorities"><header><div><span>01 · WEEKLY FOCUS</span><h2>Top 2 priorities</h2></div><strong>{list("top").filter(item => item.status !== "done").length}/2 active</strong></header>{cards("top")}{list("top").filter(item => item.status !== "done").length < 2 && editor("top")}</section><section className="priorityDays">{buckets.slice(1).map((bucket, index) => <article className="priorityDay" key={bucket}><header><span>0{index + 2}</span><h3>{labels[bucket]}</h3><small>{list(bucket).filter(item => item.status === "done").length}/{list(bucket).length} done</small></header>{cards(bucket)}{editor(bucket)}</article>)}</section></>}</div>;
}
function Today({ data, overdue, open, act }: {
    data: Data;
    overdue: Prospect[];
    open: (id: number) => void;
    act: (id: number, action: "handled" | "snooze" | "not_relevant") => void;
}) { const overdueIds = new Set(overdue.map(p => p.id)), items = data.replies.filter(reply => overdueIds.has(reply.prospect_id)); return <section className="overdueOnly"><header><div><span>REPLY QUEUE</span><h2>{items.length} overdue positive {items.length === 1 ? 'reply' : 'replies'}</h2><p>Only opportunities where the prospect replied positively and we still need to respond.</p></div></header>{items.length === 0 ? <div className="inboxEmpty"><strong>Nothing overdue.</strong><small>Every positive opportunity has been handled.</small></div> : <div className="replyList">{items.map((r, i) => <article className={`replyCard ${i === 0 ? 'urgent' : ''}`} style={{ '--reply-index': i } as Record<string, number>} key={r.id}><div className={`personAvatar ${i % 2 ? 'violet' : 'coral'}`}>{initials(r.first_name, r.last_name)}</div><div className="replyMain"><div className="replyTop"><div><h3>{r.first_name} {r.last_name}</h3><span>{[r.title, r.company_name, r.campaign_name].filter(Boolean).join(" · ")}</span></div><span className="actionDue overdue">{rel(r.deadline_at)}</span></div><p className="replyPreview">{preview(r.body)}</p></div><div className="cardActions"><button className="openButton" onClick={() => open(r.prospect_id)}><i>↗</i><b>Review</b><span>Open details</span></button><button className="doneButton" onClick={() => act(r.prospect_id, "handled")}><i>✓</i><b>Replied</b><span>Mark handled</span></button><button className="snoozeButton" onClick={() => act(r.prospect_id, "snooze")}><i>◷</i><b>Snooze</b><span>Until tomorrow</span></button></div></article>)}</div>}</section>; }
function AnimatedMetricValue({ value }: {
    value: number | string;
}) { const raw = String(value), match = raw.match(/^([^\d-]*)(-?[\d,]+)(.*)$/), target = match ? Number(match[2].replaceAll(',', '')) : NaN, prefix = match?.[1] ?? '', suffix = match?.[3] ?? '', [display, setDisplay] = useState(raw); useEffect(() => { if (!Number.isFinite(target) || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    return; let frame = 0, start = 0; const tick = (now: number) => { if (!start)
    start = now; const progress = Math.min((now - start) / 720, 1), next = Math.round(target * (1 - Math.pow(1 - progress, 3))); setDisplay(`${prefix}${n(next)}${suffix}`); if (progress < 1)
    frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame); }, [target, prefix, suffix]); return <>{display}</>; }
function ActivityChart({ points }: {
    points: AnalyticsData['activity'];
}) { if (!points?.length)
    return null; const width = 1000, height = 210, pad = 26, emailMax = Math.max(...points.map(p => p.emails_sent), 1), replyMax = Math.max(...points.map(p => p.replies), 1), x = (i: number) => pad + (i * (width - pad * 2)) / Math.max(points.length - 1, 1), line = (key: 'emails_sent' | 'replies', max: number) => points.map((p, i) => `${x(i)},${height - pad - (p[key] / max) * (height - pad * 2)}`).join(' '), labels = [points[0], points[Math.floor(points.length / 2)], points.at(-1)!]; return <section className="activityChart"><header><div><span>Outbound activity</span><h2>Sending and conversations over time</h2></div><div className="chartLegend"><b><i className="emailDot"/>Emails sent</b><b><i className="replyDot"/>Replies</b></div></header><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Outbound activity"><defs><linearGradient id="emailGlow" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8b5cf6"/><stop offset="1" stopColor="#d8b4fe"/></linearGradient><linearGradient id="replyGlow" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#22d3ee"/><stop offset="1" stopColor="#60a5fa"/></linearGradient></defs>{[.25, .5, .75].map(v => <line key={v} x1={pad} x2={width - pad} y1={pad + (height - pad * 2) * v} y2={pad + (height - pad * 2) * v} className="chartGrid"/>)}<polyline points={line('emails_sent', emailMax)} className="emailLine"/><polyline points={line('replies', replyMax)} className="replyLine"/></svg><div className="chartDates">{labels.map((p, i) => <span key={`${p.date}-${i}`}>{new Date(`${p.date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>)}</div></section>; }
function ClientReport({ analytics, clients, clientId, range, changeClient, setRange }: {
    analytics: AnalyticsData | null;
    clients: ClientWorkspace[];
    clientId: number;
    range: string;
    changeClient: (id: number) => void;
    setRange: (value: string) => void;
}) {
    const [publishing, setPublishing] = useState(false), [shareUrl, setShareUrl] = useState(""), [history, setHistory] = useState<ReportHistory[]>([]), [copied, setCopied] = useState<number | null>(null);
    const loadHistory = useCallback(async () => { if (!clientId)
        return; const response = await fetch(`/api/reports?clientId=${clientId}`, { cache: 'no-store' }); if (response.ok) {
        const result = await response.json() as {
            reports: ReportHistory[];
        };
        setHistory(result.reports);
    } }, [clientId]);
    useEffect(() => { void loadHistory(); }, [loadHistory]);
    if (!analytics)
        return <div className="loadingExperience compact"><div className="loaderOrbit"><span><img src="/venluto-brain-3d.png" alt=""/></span><i /></div><strong>Building the client report</strong><small>Pulling campaign and pipeline results…</small></div>;
    const t = analytics.totals, ratio = (a: number, b: number) => b ? Math.round(a / b * 1000) / 10 : 0, replyRate = ratio(t.replies, t.peopleContacted), opportunityRate = ratio(t.opportunities, t.peopleContacted), replyToOpportunity = ratio(t.opportunities, t.replies), bookingRate = ratio(t.meetingsBooked, t.opportunities), showRate = ratio(t.meetingsCompleted, t.meetingsBooked), closeRate = ratio(t.closedWon, t.meetingsCompleted), period = range === '7d' ? 'Weekly' : range === '30d' ? 'Monthly' : range === '90d' ? 'Quarterly' : range === 'all' ? 'All-time' : `${range} review`, periodDetail = range === 'all' ? 'All captured data' : `Last ${range}`;
    const primary = replyRate < .5 ? { label: 'DELIVERABILITY IS THE CONSTRAINT', title: `Only ${replyRate}% of ${n(t.peopleContacted)} contacted people replied.`, copy: `With ${n(t.emailsSent)} emails sent, the response signal is below the 0.5% healthy threshold. Audit inbox placement, domains and copy risk before scaling or changing the offer.` } : t.replies > 0 && replyToOpportunity < 10 ? { label: 'THE LIST OR OFFER IS THE CONSTRAINT', title: `${n(t.replies)} replies produced only ${n(t.opportunities)} opportunities.`, copy: `Only ${replyToOpportunity}% of replies became qualified interest. The sending system is creating conversations, but the audience fit, pain relevance or promised outcome needs work.` } : t.opportunities > 0 && bookingRate < 15 ? { label: 'MEETING CONVERSION IS THE CONSTRAINT', title: `${n(t.opportunities)} opportunities produced only ${n(t.meetingsBooked)} meetings.`, copy: `The ${bookingRate}% booking rate points to speed-to-lead, follow-up depth or a weak reason to meet—not deliverability. Respond quickly, make the call valuable and run 3–7 human follow-ups.` } : t.meetingsBooked > 0 && showRate < 70 ? { label: 'SHOW RATE IS THE CONSTRAINT', title: `${n(t.meetingsBooked)} meetings were booked, but only ${n(t.meetingsCompleted)} showed.`, copy: `A ${showRate}% show rate points to calendar and pipeline management. Add immediate confirmation, proof before the call, and 24-hour plus 30-minute reminders.` } : { label: 'THE FUNNEL IS MOVING', title: `${n(t.peopleContacted)} contacts created ${n(t.opportunities)} opportunities and ${n(t.meetingsBooked)} meetings.`, copy: 'No critical threshold is currently failing. Focus the next review on the strongest campaign pattern and scale it without weakening reply quality.' };
    const findings = [
        replyRate < .5 ? { tone: 'risk', label: 'Deliverability', title: 'Reply rate is below 0.5%', copy: 'The first constraint is likely inbox placement or spam. Pause scaling and audit domains, sending health, copy risk and inbox placement before changing the offer.' } : { tone: 'good', label: 'Deliverability', title: `${replyRate}% reply rate`, copy: 'Reply volume is above the 0.5% diagnostic threshold. Keep monitoring inbox placement while optimizing the next conversion point.' },
        t.replies > 0 && replyToOpportunity < 10 ? { tone: 'risk', label: 'Audience & offer', title: `Only ${replyToOpportunity}% of replies qualified`, copy: `${n(t.replies)} replies created ${n(t.opportunities)} opportunities. Review ICP fit, pain relevance and whether the promised outcome is strong enough for this audience.` } : { tone: t.opportunities ? 'good' : 'quiet', label: 'Audience & offer', title: t.opportunities ? `${t.opportunities} qualified opportunities from ${t.replies} replies` : 'Not enough signal yet', copy: t.opportunities ? `${replyToOpportunity}% of replies became qualified interest. Compare campaigns to find the list and offer combination producing the strongest signal.` : 'Generate reply volume first, then judge list and offer quality.' },
        t.opportunities > 0 && bookingRate < 15 ? { tone: 'risk', label: 'Conversion', title: `Only ${bookingRate}% of opportunities booked`, copy: `${n(t.opportunities)} positive opportunities produced ${n(t.meetingsBooked)} meetings. Improve response speed, give a concrete reason to meet and run 3–7 human follow-ups.` } : { tone: t.meetingsBooked ? 'good' : 'quiet', label: 'Conversion', title: t.meetingsBooked ? `${bookingRate}% opportunity-to-meeting rate` : 'No meeting signal yet', copy: t.meetingsBooked ? `${n(t.meetingsBooked)} meetings came from ${n(t.opportunities)} opportunities. Protect the follow-up pattern that is converting interest.` : 'Meeting conversion will appear after opportunities move into the booked stage.' },
        t.meetingsBooked > 0 && showRate < 70 ? { tone: 'risk', label: 'Show rate', title: `${showRate}% of booked meetings showed`, copy: 'The likely gap is calendar and pipeline management. Add immediate confirmation, a 24-hour reminder, a 30-minute agenda message and relevant proof before the call.' } : { tone: t.meetingsBooked ? 'good' : 'quiet', label: 'Show rate', title: t.meetingsBooked ? `${showRate}% show rate` : 'No booked meetings yet', copy: t.meetingsBooked ? 'The meeting nurture process is holding. Keep reminders, agenda-setting and pre-call proof consistent.' : 'Show-rate analysis starts when meetings are booked.' }
    ];
    const topCampaigns = [...analytics.campaigns].sort((a, b) => b.opportunities - a.opportunities || b.replies - a.replies).slice(0, 6), metrics = [['People contacted', n(t.peopleContacted)], ['Emails sent', n(t.emailsSent)], ['Replies', n(t.replies)], ['Reply rate', `${replyRate}%`], ['Opportunities', n(t.opportunities)], ['Opportunity rate', `${opportunityRate}%`], ['Meetings booked', n(t.meetingsBooked)], ['Meeting efficiency', analytics.ratios.meeting ? `1:${n(analytics.ratios.meeting)}` : '—'], ['Showed up', n(t.meetingsCompleted)], ['Show rate', `${showRate}%`], ['Closed won', n(t.closedWon)], ['New MRR', `$${n(Math.round(t.revenueCents / 100))}`]];
    async function publish() { setPublishing(true); setShareUrl(""); const report = analytics!; const snapshot = { client: report.client, range: report.range, totals: report.totals, ratios: report.ratios, campaigns: report.campaigns }; const response = await fetch('/api/reports', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ snapshot }) }), result = await response.json().catch(() => ({})); setPublishing(false); if (response.ok && result.url) {
        setShareUrl(result.url);
        await navigator.clipboard.writeText(result.url);
        await loadHistory();
    } }
    async function copyReport(item: ReportHistory) { await navigator.clipboard.writeText(item.url); setCopied(item.id); window.setTimeout(() => setCopied(current => current === item.id ? null : current), 1800); }
    const rangeName = (value: string) => value === '7d' ? 'Weekly · 7 days' : value === '30d' ? 'Monthly · 30 days' : value === '60d' ? '60-day review' : value === '90d' ? 'Quarterly · 90 days' : 'All-time report';
    return <div className="reportStudio"><section className="reportControls"><div><span>REPORT BUILDER</span><strong>Select a client and reporting period</strong><small>{shareUrl ? 'Share link created and copied to your clipboard.' : 'The report updates from the same live data used across Venluto OS.'}</small>{shareUrl && <a className="reportShareLink" href={shareUrl} target="_blank" rel="noreferrer">Open published report ↗</a>}</div><label><span>Client</span><select value={clientId} onChange={e => { setShareUrl(''); changeClient(Number(e.target.value)); }}>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label><label><span>Period</span><select value={range} onChange={e => { setShareUrl(''); setRange(e.target.value); }}><option value="7d">Weekly · 7 days</option><option value="30d">Monthly · 30 days</option><option value="60d">60 days</option><option value="90d">Quarterly · 90 days</option><option value="all">All time</option></select></label><button disabled={publishing} onClick={publish}><i>↗</i> {publishing ? 'Publishing…' : 'Publish online'}</button></section>{history.length > 0 && <section className="reportHistory"><header><div><span>PUBLISHED REPORTS</span><h2>Report history</h2></div><small>{history.length} saved {history.length === 1 ? 'report' : 'reports'} for {analytics.client.name}</small></header><div>{history.map(item => <article key={item.id}><div className="reportHistoryIcon">◈</div><div><strong>{rangeName(item.range_key)}</strong><span>Published {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · {new Date(item.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span></div><a href={item.url} target="_blank" rel="noreferrer">Open report ↗</a><button onClick={() => copyReport(item)}>{copied === item.id ? 'Copied ✓' : 'Copy link'}</button></article>)}</div></section>}
 <article className="clientReport"><header className="reportCover"><div className="reportBrand"><span><img src="/venluto-logo.jpeg" alt="Venluto"/></span><b>VENLUTO × {analytics.client.name.toUpperCase()}</b><small>{period} growth report · {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</small></div><p>OUTBOUND PERFORMANCE · {periodDetail.toUpperCase()}</p><h2>From outbound activity<br />to <em>business outcomes.</em></h2><p className="reportIntro">A clear view of what moved, where the funnel is working and the next constraint to solve.</p><div className="reportVerdict"><span>{primary.label}</span><strong>{primary.title}</strong><p>{primary.copy}</p></div><div className="reportHeroStats"><div><strong>{n(t.peopleContacted)}</strong><span>people contacted</span></div><div><strong>{n(t.replies)}</strong><span>replies</span></div><div><strong>{n(t.opportunities)}</strong><span>opportunities</span></div><div><strong>{n(t.meetingsBooked)}</strong><span>meetings booked</span></div></div></header>
 <section className="reportSection reportScorecard"><div className="reportSectionTitle"><span>01 · SCORECARD</span><h3>Every number that matters.</h3><p>Email activity and Venluto pipeline outcomes, measured inside the selected period.</p></div><div>{metrics.map(([label, value], index) => <article key={label} style={{ '--report-index': index } as Record<string, number>}><span>{label}</span><strong>{value}</strong></article>)}</div></section>
 <section className="reportSection reportFunnel"><div className="reportSectionTitle"><span>02 · FUNNEL</span><h3>Where activity becomes revenue.</h3></div><div className="reportFunnelFlow"><article><b>01</b><strong>{n(t.replies)}</strong><span>Replies</span></article><i>→</i><article><b>02</b><strong>{n(t.opportunities)}</strong><span>Opportunities · {opportunityRate}%</span></article><i>→</i><article><b>03</b><strong>{n(t.meetingsBooked)}</strong><span>Booked · {bookingRate}%</span></article><i>→</i><article><b>04</b><strong>{n(t.meetingsCompleted)}</strong><span>Showed · {showRate}%</span></article><i>→</i><article><b>05</b><strong>{n(t.closedWon)}</strong><span>Closed · {closeRate}%</span></article></div><div className="reportEfficiency"><div><span>OPPORTUNITY EFFICIENCY</span><strong>{analytics.ratios.positiveReply ? `1 opportunity per ${n(analytics.ratios.positiveReply)} contacts` : 'Awaiting opportunity signal'}</strong></div><div><span>MEETING EFFICIENCY</span><strong>{analytics.ratios.meeting ? `1 meeting per ${n(analytics.ratios.meeting)} emails` : 'Awaiting booked meetings'}</strong></div></div></section>
 <section className="reportSection reportDiagnosis"><div className="reportSectionTitle"><span>03 · PLAYBOOK DIAGNOSIS</span><h3>What the numbers are telling us.</h3><p>Automated analysis follows the Venluto operating playbook.</p></div><div>{findings.map((finding, index) => <article className={finding.tone} key={finding.label}><b>0{index + 1} · {finding.label}</b><h4>{finding.title}</h4><p>{finding.copy}</p></article>)}</div></section>
 <section className="reportSection reportCampaigns"><div className="reportSectionTitle"><span>04 · CAMPAIGNS</span><h3>The messages creating signal.</h3><p>Ranked by qualified opportunities, then total replies.</p></div><div className="reportCampaignTable"><div className="reportCampaignHead"><span>Campaign</span><span>Contacted</span><span>Replies</span><span>Reply rate</span><span>Opportunities</span></div>{topCampaigns.map((campaign, index) => <article key={campaign.id}><div><b>{String(index + 1).padStart(2, '0')}</b><span><strong>{campaign.name}</strong><small>{campaign.status ?? 'tracked'}</small></span></div><span>{n(campaign.contacted)}</span><span>{n(campaign.replies)}</span><span>{campaign.contacted ? `${ratio(campaign.replies, campaign.contacted)}%` : '—'}</span><span>{n(campaign.opportunities)}</span></article>)}{!topCampaigns.length && <p>No campaign activity in this period.</p>}</div></section>
 <footer className="reportFooter"><div><span>NEXT REVIEW</span><strong>Keep the learning loop moving.</strong><p>Use this report to decide what to pause, what to repair and what is ready to scale. Review the same funnel again at the end of the next reporting period.</p></div><div><img src="/venluto-logo.jpeg" alt=""/><span>Prepared by Venluto<br />Outbound systems that compound.</span></div></footer></article></div>;
}
function Overview({ analytics, range, setRange }: {
    analytics: AnalyticsData | null;
    range: string;
    setRange: (value: string) => void;
}) { if (!analytics)
    return <div className="loadingExperience compact"><div className="loaderOrbit"><span><img src="/venluto-brain-3d.png" alt=""/></span><i></i></div><strong>Updating campaign analytics</strong><small>Loading the selected reporting period…</small></div>; const t = analytics.totals, c = analytics.comparison, showRate = t.meetingsBooked ? Math.round(t.meetingsCompleted / t.meetingsBooked * 100) : 0, closeRate = t.meetingsCompleted ? Math.round(t.closedWon / t.meetingsCompleted * 100) : 0, pendingOutbound = !analytics.analyticsComplete; const cards = [['People contacted', pendingOutbound && t.peopleContacted === 0 ? 'Updating…' : t.peopleContacted, c.peopleContacted], ['Emails sent', pendingOutbound && t.emailsSent === 0 ? 'Updating…' : t.emailsSent, c.emailsSent], ['Replies', pendingOutbound && t.replies === 0 ? 'Updating…' : t.replies, c.replies], ['Opportunities', t.opportunities, c.opportunities], ['Meetings booked', t.meetingsBooked, c.meetingsBooked], ['Showed up', t.meetingsCompleted, c.meetingsCompleted], ['Show rate', `${showRate}%`, c.meetingsCompleted], ['Closed won', t.closedWon, c.closedWon], ['Close rate', `${closeRate}%`, c.closedWon], ['New MRR', `$${n(Math.round(t.revenueCents / 100))}`, c.revenueCents]]; return <div className="overviewPage"><div className="overviewGlow" aria-hidden="true"/><div className="overviewToolbar"><div><strong>Workspace metrics</strong><small>{pendingOutbound ? 'Refreshing campaign data in the background. Verified values will remain visible.' : 'Pipeline results use the actual booked, show-up and close dates saved on each lead.'}</small></div><div>{['7d', '30d', '60d', '90d', 'all'].map(r => <button className={range === r ? 'active' : ''} aria-pressed={range === r} onClick={() => setRange(r)} key={r}>{r === 'all' ? 'All time' : r}</button>)}</div></div><div className="overviewMetrics" key={range}>{cards.map(([label, value, change], index) => <article key={String(label)} style={{ '--card-index': index } as Record<string, number>}><i className="metricShine" aria-hidden="true"/><span>{label}</span><strong><AnimatedMetricValue value={typeof value === 'number' ? value : String(value)}/></strong><div><small>{range === 'all' ? 'all captured data' : `last ${range}`}</small><em className={Number(change) >= 0 ? 'up' : 'down'}>{Number(change) >= 0 ? '↑' : '↓'} {Number(change) >= 0 ? '+' : ''}{change}%</em></div></article>)}</div><ActivityChart key={`chart-${range}`} points={analytics.activity}/><div className="ratioStrip"><div><span>Opportunity efficiency</span><strong>{analytics.ratios.positiveReply ? `1:${n(analytics.ratios.positiveReply)}` : 'Waiting for opportunity sync'}</strong><small>contacts per opportunity</small></div><div><span>Meeting efficiency</span><strong>{analytics.ratios.meeting ? `1:${n(analytics.ratios.meeting)}` : 'Waiting for sent-volume sync'}</strong><small>emails per meeting booked</small></div></div><FunnelLeads analytics={analytics} range={range}/><Campaigns analytics={analytics}/></div>; }
function FunnelLeads({ analytics, range }: {
    analytics: AnalyticsData;
    range: string;
}) {
    const days = range === '7d' ? 7 : range === '60d' ? 60 : range === '90d' ? 90 : 30;
    const dateFor = (lead: AnalyticsData['inbox'][number], tag: string) => tag === 'meeting_booked' ? lead.meeting_booked_at : tag === 'showed' ? lead.showed_at : lead.expected_close_date;
    const within = (value: string | null) => {
        if (!value) return false;
        const timestamp = new Date(String(value)).getTime(), now = Date.now();
        return Number.isFinite(timestamp) && timestamp <= now && (range === 'all' || timestamp >= now - days * 86400000);
    };
    const stages = [{ tag: 'meeting_booked', title: 'Meetings booked' }, { tag: 'showed', title: 'Showed up' }, { tag: 'closed_won', title: 'Closed won' }];
    return <section className="funnelRoster"><header><div><span>PIPELINE ROSTER · {range === 'all' ? 'ALL TIME' : range.toUpperCase()}</span><h2>Who moved through the funnel</h2></div><small>Showing milestones reached in the selected period · a lead can appear in every stage they reached</small></header><div>{stages.map(stage => { const leads = analytics.inbox.filter(lead => within(dateFor(lead, stage.tag)) && (stage.tag !== 'closed_won' || lead.pipeline_tag === 'closed_won')).sort((a, b) => new Date(String(dateFor(b, stage.tag))).getTime() - new Date(String(dateFor(a, stage.tag))).getTime()); return <article key={stage.tag} className={stage.tag}><div className="funnelRosterTitle"><strong>{stage.title}</strong><b>{leads.length}</b></div>{leads.length ? leads.map(lead => { const milestoneDate = dateFor(lead, stage.tag); return <div className="funnelLead" key={lead.prospect_id}><i>{initials(lead.first_name, lead.last_name)}</i><span><strong>{lead.first_name} {lead.last_name}</strong><small>{lead.company_name ?? lead.email}</small><em>{lead.campaign_name}</em></span><time>{new Date(String(milestoneDate)).toLocaleDateString()}{stage.tag === 'closed_won' && Number(lead.deal_value_cents) > 0 ? <b>${n(Math.round(Number(lead.deal_value_cents) / 100))}</b> : null}</time></div>; }) : <p>No leads reached this milestone in the selected period.</p>}</article>; })}</div></section>;
}
function Campaigns({ analytics }: {
    analytics: AnalyticsData | null;
}) { const client = analytics?.client.name ?? 'client', period = analytics?.range === 'all' ? 'all-time' : analytics?.range; return <section className="performanceTable wideTable"><div><h2>Email campaigns · {period}</h2><span>Lead totals include everyone enrolled in each campaign. Activity reflects the selected period.</span></div><div className="tableWrap"><table><thead><tr><th>Campaign</th><th>Leads (total)</th><th>Contacted</th><th>Emails sent</th><th>Replies</th><th>Reply rate</th><th>Opportunities</th><th>Contact:lead</th><th>Booked</th><th>Showed</th><th>Closed won</th><th>New MRR</th></tr></thead><tbody>{analytics?.campaigns.map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.provider === 'plusvibe' ? 'PlusVibe' : c.provider === 'instantly' ? 'Instantly' : 'Smartlead'} · {c.status ?? 'tracked'}</small></td><td>{c.lead_count == null ? '—' : n(c.lead_count)}</td><td>{n(c.contacted)}</td><td>{n(c.emails_sent)}</td><td>{n(c.replies)}</td><td>{c.contacted ? (c.replies / c.contacted * 100).toFixed(1) : '0.0'}%</td><td>{n(c.opportunities)}</td><td>{c.opportunities ? `1:${n(Math.round(c.contacted / c.opportunities))}` : '—'}</td><td>{n(c.booked)}</td><td>{n(c.completed)}</td><td>{n(c.closed_won)}</td><td>${n(Math.round(Number(c.revenue_cents) / 100))}</td></tr>)}</tbody></table></div>{!analytics?.campaigns.length && <p className="empty large">No {client} campaigns found yet. Provider discovery will retry automatically.</p>}</section>; }
function ConversationTimeline({ reply }: { reply: AnalyticsData["inbox"][number] | null }) {
    if (!reply)
        return null;
    const stored = reply.conversation ?? [], hasInbound = stored.some(message => message.direction === 'inbound');
    const messages = [...(hasInbound ? [] : [{ id: `reply-${reply.id}`, direction: 'inbound' as const, sender_name: `${reply.first_name} ${reply.last_name}`.trim() || reply.company_name || reply.email, sender_email: reply.email, body: reply.body, sent_at: reply.received_at }]), ...stored].sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime());
    return <div className="conversationTimeline">{messages.map(message => <article className={message.direction} key={message.id}><header><b>{message.direction === 'outbound' ? 'Sent by ' : 'Received from '}{message.sender_name}</b><time>{new Date(message.sent_at).toLocaleString()}</time></header>{message.sender_email && <small>{message.sender_email}</small>}<EmailMessageContent body={cleanDisplayedEmail(message.body, message.direction)}/></article>)}</div>;
}
function EmailMessageContent({ body }: { body: string }) {
    const header = body.match(/(?:^|\n)((?:From|Sent|To|Subject):[^\n]*(?:\n(?:From|Sent|To|Subject):[^\n]*){1,3})(?:\n|$)/i);
    const renderLinkedText = (text: string) => {
        return <>{text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s<>()\]]+)/g).map((part, index) => {
            const named = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
            if (named) return <a key={index} href={named[2]} target="_blank" rel="noreferrer">{named[1]} ↗</a>;
            return /^https?:\/\//i.test(part) ? <a key={index} href={part} target="_blank" rel="noreferrer">{part} ↗</a> : part;
        })}</>;
    };
    const renderText = (text: string, key: string) => paragraphs(text).map((part, index) => <p key={`${key}-${index}`}>{renderLinkedText(part)}</p>);
    if (!header || header.index === undefined) return <div>{renderText(body, 'body')}</div>;
    const before = body.slice(0, header.index).trim(), after = body.slice(header.index + header[0].length).trim();
    return <div>{before && renderText(before, 'before')}<div className="emailMetaBlock">{header[1].split('\n').map((line, index) => { const separator = line.indexOf(':'); return <div key={index}><strong>{line.slice(0, separator + 1)}</strong><span>{line.slice(separator + 1).trim()}</span></div>; })}</div>{after && <div className="emailMessageBody">{renderText(after, 'after')}</div>}</div>;
}
function Inbox({ analytics, open }: {
    analytics: AnalyticsData | null;
    open: (id: number) => void;
}) { const [filter, setFilter] = useState('all'), [search, setSearch] = useState(''), campaigns = [...new Set(analytics?.campaigns.map(c => c.name) ?? [])], query = search.trim().toLowerCase(), items = analytics?.inbox.filter(r => (filter === 'all' || r.campaign_name === filter) && (!query || [r.first_name, r.last_name, r.email, r.company_name, r.company_domain].some(value => String(value ?? '').toLowerCase().includes(query)))) ?? [], countFor = (name: string) => analytics?.inbox.filter(r => r.campaign_name === name).length ?? 0; return <div className="readOnlyInbox"><div className="inboxToolbar"><div className="readOnlyNotice"><i>✦</i><span><b>Positive opportunities</b> · Interested, Information Request and Meeting Request.</span></div><div className="searchControls"><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search lead, company, email or domain…" aria-label="Search opportunity replies"/><select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All campaigns ({analytics?.inbox.length ?? 0} opportunities)</option>{campaigns.map(c => <option key={c} value={c}>{c} ({countFor(c)} opportunities)</option>)}</select></div></div>{items.length === 0 && <div className="inboxEmpty"><strong>No matching opportunity replies.</strong><small>Try another lead, company, email, domain or campaign.</small></div>}{items.map((reply, index) => <article className="positiveReplyCard" style={{ '--reply-index': index } as Record<string, number>} key={reply.id}><div className="personAvatar coral">{initials(reply.first_name, reply.last_name)}</div><div className="positiveReplyBody"><div className="positiveReplyHead"><h3>{reply.first_name} {reply.last_name}<span>{reply.reply_category}</span></h3><time>{new Date(reply.received_at).toLocaleDateString()}</time></div><small>{reply.email} · {reply.company_name}{reply.company_domain ? ` · ${reply.company_domain}` : ''}</small>{reply.conversation?.length ? <ConversationTimeline reply={reply}/> : <blockquote>{paragraphs(reply.body).map((p, i) => <p key={i}>{p}</p>)}</blockquote>}<footer><span>{reply.campaign_name}</span><div className="replyContactActions">{reply.linkedin_url && <a className="linkedin" href={reply.linkedin_url} target="_blank" rel="noreferrer"><i>in</i> LinkedIn</a>}{reply.phone_number && <a className="whatsapp" href={`https://wa.me/${reply.phone_number}`} target="_blank" rel="noreferrer"><i>◔</i> WhatsApp</a>}<button onClick={() => open(reply.prospect_id)}><i>↗</i> Review lead</button></div></footer></div></article>)}</div>; }
function Playbooks({ clientId }: {
    clientId: number;
}) {
    const [items, setItems] = useState<Array<{
        id: number;
        kind: string;
        title: string;
        content: string;
        url: string | null;
        tag: string | null;
    }>>([]), [steps, setSteps] = useState<Array<{
        id: number;
        title: string;
        status: string;
    }>>([]), [kind, setKind] = useState("template"), [title, setTitle] = useState(""), [content, setContent] = useState(""), [url, setUrl] = useState(""), [selectedGuide, setSelectedGuide] = useState<number | null>(null);
    const refresh = useCallback(async () => { if (!clientId)
        return; const r = await fetch("/api/playbooks?clientId=" + clientId); if (r.ok) {
        const v = await r.json();
        setItems(v.items);
        setSteps(v.steps);
    } }, [clientId]);
    useEffect(() => { refresh(); }, [refresh]);
    async function save(e: React.FormEvent) { e.preventDefault(); if (!title.trim())
        return; const r = await fetch("/api/playbooks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId, kind, title, content, url, tag: kind === "template" ? "Reusable" : "Client asset" }) }); if (r.ok) {
        setTitle("");
        setContent("");
        setUrl("");
        await refresh();
    } }
    async function toggle(id: number, status: string) { await fetch("/api/playbooks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId, id, status: status === "done" ? "pending" : "done" }) }); await refresh(); }
    const guides = [{ signal: "Reply rate below 0.5%", title: "Campaigns are not getting replies?", cause: "Likely deliverability or spam placement", action: "Pause scaling. Check inbox placement, domains, copy risk and sending health before changing the offer.", steps: ["Check SPF, DKIM, DMARC and inbox placement", "Review bounce rate and mailbox health", "Remove risky copy before changing the offer"] }, { signal: "Replies above 0.5%, no opportunities", title: "Replies, but no qualified interest?", cause: "Usually the list or offer", action: "Review ICP fit, pain relevance and whether the promised outcome is strong enough for this audience.", steps: ["Audit 20 replies for repeated objections", "Compare the list against the real buying trigger", "Rewrite the offer around one measurable outcome"] }, { signal: "Opportunities, no meetings", title: "Positive replies are not converting into a meeting?", cause: "Speed-to-lead, follow-up or weak CTA", action: "Respond inside five minutes, give a concrete reason to meet and run 3–7 follow-ups. Most teams stop after two.", steps: ["Reply within five minutes", "Use a low-friction, specific CTA", "Run 3–7 human follow-ups before closing the loop"] }, { signal: "Meetings booked, low show rate", title: "People book but do not show?", cause: "Reminder and nurture gap", action: "Use calendar reminders, a 30-minute agenda message and a relevant VSL, case study or teardown before the call.", steps: ["Confirm the agenda immediately", "Send a relevant proof asset before the call", "Run 24-hour and 30-minute reminders"] }];
    return <div className="playbookHub"><section className="diagnosisWizard"><header><span>GUIDED DIAGNOSIS</span><h2>What problem are you seeing?</h2><p>Select the symptom. Venluto will identify the likely bottleneck and give you the next checks in order.</p></header>{selectedGuide!==null?<div className="wizardResult"><div className="wizardResultHead"><div><small>DIAGNOSIS · 0{selectedGuide+1}</small><h3>{guides[selectedGuide].cause}</h3><p>{guides[selectedGuide].action}</p></div><button onClick={()=>setSelectedGuide(null)}>← Choose another problem</button></div><ol>{guides[selectedGuide].steps.map((step,index)=><li key={step}><i>{index+1}</i><span>{step}</span></li>)}</ol><footer><b>Selected symptom</b><span>{guides[selectedGuide].signal}</span></footer></div>:<div className="wizardChoices">{guides.map((guide,index)=><button key={guide.title} onClick={()=>setSelectedGuide(index)}><i>0{index+1}</i><span><small>{guide.signal}</small><strong>{guide.title}</strong><em>Diagnose →</em></span></button>)}</div>}</section><section className="diagnosticHeader compact"><span>QUICK REFERENCE</span><h2>All funnel playbooks</h2><p>Open any card to review its checks without leaving the page.</p></section><div className="diagnosticGrid">{guides.map((g, i) => <details key={g.title}><summary><b>0{i + 1} · {g.signal}</b><h3>{g.title}</h3><strong>{g.cause}</strong><p>{g.action}</p><em>Open playbook ↓</em></summary><ol>{g.steps.map(step => <li key={step}>{step}</li>)}</ol></details>)}</div><details className="salesFramework"><summary><span>05 · SALES CONVERSION</span><h2>Can’t close at the target price—or prospects stall after the first meeting?</h2><strong>Use the Discovery → Growth Plan → Decision framework</strong><em>Open full sales playbook ↓</em></summary><div className="salesFrameworkBody"><section><b>CALL 1</b><h3>Discovery call</h3><p>This discovery determines most of whether the deal closes. Diagnose before presenting.</p><ol><li>What is their goal—the North Star outcome they want to accomplish?</li><li>What problems or blockers prevent that outcome?</li><li>What constraints are they operating under?</li><li>What are they doing now, what have they tried, and what worked or failed?</li><li>How does the business change if they achieve the goal? What will it allow them to do?</li><li>What happens if they do not accomplish it?</li><li>If we can help reach that outcome, are they willing to take action?</li><li>Collect the KPIs and numbers needed to quantify the transformation.</li></ol><blockquote>“You’re a fit for our solution. We’d like to create a custom growth plan showing how you can reach [their outcome]. Does that sound good?”</blockquote><p><b>Must:</b> book the next call while you are still on this call. Offer two concrete times. Do not leave scheduling to email or LinkedIn.</p></section><section><b>CALL 2</b><h3>Custom growth plan</h3><p>Treat every opportunity like a $1B deal. Present a professional roadmap before discussing the product or service.</p><ul><li><b>Case studies:</b> proof relevant to their situation.</li><li><b>Expected outcome:</b> business results, not features.</li><li><b>How it works:</b> simple steps proving you understand their world and the method to reach the outcome.</li><li><b>Market alternatives:</b> two other paths, including their real cost and trade-offs.</li><li><b>Revenue growth:</b> model the transformation using numbers collected during discovery—without making unsupported promises.</li><li><b>What we do vs. what they do:</b> show the complete value stack, individual component costs, responsibilities, and why the combined plan is more efficient.</li><li><b>Before pricing:</b> confirm the plan makes sense and ask how they see it working in their business.</li><li><b>Product walkthrough:</b> keep it visual and under five minutes.</li><li><b>Pricing:</b> present at least three options.</li></ul><p><b>Must:</b> book the decision call before ending. Position it as the session where you show exactly how implementation works for whichever plan they prefer.</p></section><section><b>CALL 3</b><h3>Decision and implementation</h3><p>Present the exact steps that begin after signature: ownership, timeline, deliverables, milestones, and what they should expect.</p><ul><li>Bring required partners or decision-makers into the call.</li><li>Resolve objections without pressure—sales means helping them make a sound decision.</li><li>If price resistance is really a trust gap, offer a pilot or front-end offer that proves value first.</li><li>Always leave the next action, owner, and date explicit.</li></ul></section><aside><b>PRO TIP</b><h3>Help outside the script.</h3><p>Share useful ideas, examples, and what has worked elsewhere. Be creative about how they can apply it in their business. Human, practical help builds more trust than “full-focus sales” and can materially improve close rates.</p></aside></div></details><div className="playbookColumns"><section className="libraryPanel"><header><div><span>REUSABLE LIBRARY</span><h2>Winning templates, angles, CTAs and assets</h2></div></header><form className="playbookForm" onSubmit={save}><select value={kind} onChange={e => setKind(e.target.value)}><option value="template">Sub-sequence / CTA</option><option value="angle">Campaign angle</option><option value="asset">Asset or guide</option></select><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. This CTA booked meetings"/><textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Paste the CTA, follow-up sequence, angle, notes or instructions…"/><input value={url} onChange={e => setUrl(e.target.value)} placeholder="Optional asset link"/><button>Save to library</button></form><div className="libraryRows">{items.map(item => <article key={item.id}><span>{item.kind}</span><div><strong>{item.title}</strong><p>{item.content || "No notes added."}</p>{item.url && <a href={item.url} target="_blank" rel="noreferrer">Open asset ↗</a>}</div></article>)}{!items.length && <p className="empty">Save your first winning CTA, angle or client asset.</p>}</div></section><aside className="roadmapPanel"><span>CLIENT ROADMAP</span><h2>What is done and what happens next</h2><p>Clients can always see project progress.</p>{steps.map(step => <button className={step.status === "done" ? "done" : ""} key={step.id} onClick={() => toggle(step.id, step.status)}><i>{step.status === "done" ? "✓" : ""}</i><span>{step.title}</span></button>)}<small>{steps.filter(s => s.status === "done").length} of {steps.length} complete</small></aside></div></div>;
}
function DealEditor({ prospect, save }: {
    prospect: Prospect;
    save: (id: number, value: number, booked: string, showed: string, closed: string) => Promise<boolean>;
}) {
    const [value, setValue] = useState(String((prospect.deal_value_cents ?? 0) / 100)), [booked, setBooked] = useState(prospect.meeting_booked_at?.slice(0, 10) ?? ''), [showed, setShowed] = useState(prospect.showed_at?.slice(0, 10) ?? ''), [closed, setClosed] = useState(prospect.expected_close_date?.slice(0, 10) ?? ''), [saving, setSaving] = useState(false);
    useEffect(() => { setValue(String((prospect.deal_value_cents ?? 0) / 100)); setBooked(prospect.meeting_booked_at?.slice(0, 10) ?? ''); setShowed(prospect.showed_at?.slice(0, 10) ?? ''); setClosed(prospect.expected_close_date?.slice(0, 10) ?? ''); }, [prospect.id, prospect.deal_value_cents, prospect.meeting_booked_at, prospect.showed_at, prospect.expected_close_date]);
    const isClosed = prospect.pipeline_tag === 'closed_won', hasShown = isClosed || prospect.pipeline_tag === 'showed';
    return <section className="dealEditor"><div><span>MEETING BOOKED DATE</span><input type="date" value={booked} onChange={e => setBooked(e.target.value)}/></div>{hasShown && <div><span>SHOW-UP DATE</span><input type="date" value={showed} onChange={e => setShowed(e.target.value)}/></div>}{isClosed && <><div><span>ACTUAL CLOSE DATE</span><input type="date" value={closed} onChange={e => setClosed(e.target.value)}/></div><div><span>NEW MRR</span><label><b>$</b><input type="number" min="0" step="100" value={value} onChange={e => setValue(e.target.value)}/></label></div></>}<button disabled={saving} onClick={async () => { setSaving(true); await save(prospect.id, Number(value) || 0, booked, showed, closed); setSaving(false); }}>{saving ? 'Saving…' : 'Save funnel details'}</button></section>;
}
function Queue({ title, children }: {
    title: string;
    children: React.ReactNode;
}) { return <section className="queue"><h2>{title}</h2>{children}</section>; }
function Prospects({ items, open, move }: { items: Prospect[]; open: (id: number) => void; move: (id: number, status: string) => void; }) {
    const [search, setSearch] = useState(''), [tag, setTag] = useState('all'), [healthFilter, setHealthFilter] = useState('all'), query = search.trim().toLowerCase();
    const tagOf = (p: Prospect) => p.pipeline_tag || (['meeting_booked', 'showed', 'closed_won'].includes(p.status) ? p.status : 'opportunity');
    const labels: Record<string, string> = { opportunity: 'Opportunity', meeting_booked: 'Meeting booked', showed: 'Showed up', closed_won: 'Closed won' };
    const healthOf = (p: Prospect) => {
        const stage = tagOf(p), now = Date.now(), deadline = p.deadline_at ? new Date(p.deadline_at).getTime() : null, booked = p.meeting_booked_at ? new Date(p.meeting_booked_at).getTime() : null;
        if (stage === 'closed_won') return { tone: 'healthy', reason: 'Closed won', next: 'Start onboarding and protect the handoff.', probability: 100 };
        if (stage === 'showed') {
            if (!p.expected_close_date) return { tone: 'risk', reason: 'Decision follow-up overdue', next: p.next_action || 'Book the decision call and confirm every stakeholder.', probability: 65 };
            if (new Date(p.expected_close_date + 'T23:59:59').getTime() < now) return { tone: 'risk', reason: 'Decision follow-up overdue', next: p.next_action || 'Confirm the blocker and reset the decision date.', probability: 55 };
            return { tone: 'watch', reason: 'Decision pending', next: p.next_action || 'Send the agreed plan and confirm the decision call.', probability: 70 };
        }
        if (stage === 'meeting_booked') {
            if (!booked) return { tone: 'risk', reason: 'Meeting follow-up overdue', next: 'Add the meeting date and send the calendar invite.', probability: 35 };
            if (booked < now - 2 * 86400000) return { tone: 'risk', reason: 'Meeting follow-up overdue', next: 'Record show/no-show and schedule the next action.', probability: 40 };
            return { tone: 'healthy', reason: 'Meeting scheduled', next: p.next_action || 'Send agenda, proof asset and reminders.', probability: 50 };
        }
        return { tone: 'watch', reason: deadline && deadline < now ? 'Opportunity follow-up' : 'Awaiting reply', next: p.next_action || 'Continue the normal reply follow-up sequence.', probability: 25 };
    };
    const openItems = items.filter(p => tagOf(p) !== 'closed_won'), attention = openItems.filter(p => ['meeting_booked', 'showed'].includes(tagOf(p)) && healthOf(p).tone === 'risk'), overdue = attention.filter(p => healthOf(p).reason.includes('overdue')), weightedMrr = items.reduce((sum, p) => sum + Number(p.deal_value_cents || 0) * healthOf(p).probability / 100, 0);
    const visible = items.filter(p => (tag === 'all' || tagOf(p) === tag) && (healthFilter === 'all' || (healthFilter === 'attention' ? attention.some(item => item.id === p.id) : !attention.some(item => item.id === p.id))) && (!query || [p.first_name, p.last_name,p.email,p.company_name,p.company_domain,p.campaign_name].some(value=>String(value??'').toLowerCase().includes(query))));
    return <><div className="crmToolbar"><p className="crmHint">One opportunity database. Email platforms supply opportunities and campaigns, internal tags track booked, showed and won. Pipeline follow-up alerts only apply after a meeting is booked.</p><div className="crmFilters"><select value={healthFilter} onChange={e => setHealthFilter(e.target.value)} aria-label="Filter by pipeline health"><option value="all">All pipeline health</option><option value="attention">Booked/showed need follow-up</option><option value="healthy">No pipeline blocker</option></select><select value={tag} onChange={e => setTag(e.target.value)}><option value="all">All opportunity tags</option>{Object.entries(labels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, company, email, domain or campaign…" aria-label="Search leads and CRM"/></div></div><section className="pipelineHealth"><button onClick={() => setHealthFilter('all')}><span>OPEN PIPELINE</span><strong>{openItems.length}</strong><small>active opportunities</small></button><button className="risk" onClick={() => setHealthFilter('attention')}><span>BOOKED / SHOWED NEED ACTION</span><strong>{attention.length}</strong><small>pipeline deals with a blocker</small></button><button className="risk" onClick={() => setHealthFilter('attention')}><span>PIPELINE FOLLOW-UPS OVERDUE</span><strong>{overdue.length}</strong><small>meeting or decision follow-ups</small></button><button><span>WEIGHTED NEW MRR</span><strong>{'$' + n(Math.round(weightedMrr / 100))}</strong><small>stage-adjusted value</small></button></section><section className="opportunityDatabase"><header><div><span>SMARTLEAD OPPORTUNITIES</span><h2>{visible.length} leads</h2></div><small>Each lead stays attributed to its original campaign</small></header><div className="opportunityRows">{visible.map(p => { const health = healthOf(p); return <article key={p.id}><button className="opportunityIdentity" onClick={() => open(p.id)}><i>{initials(p.first_name, p.last_name)}</i><span><strong>{p.first_name} {p.last_name}</strong><small>{p.company_name}{p.company_domain ? ' · ' + p.company_domain : ''}</small><em>{p.email}</em><em>{p.campaign_name ?? 'Campaign unavailable'}{p.reply_category ? ' · ' + p.reply_category : ''}</em></span></button><select className={'opportunityTag ' + tagOf(p)} value={tagOf(p)} onChange={e => move(p.id, e.target.value)} aria-label={'Tag ' + p.first_name + ' ' + p.last_name}><option value="opportunity">Opportunity</option><option value="meeting_booked">Meeting booked</option><option value="showed">Showed up</option><option value="closed_won">Closed won</option></select><span className="opportunityValue">{p.deal_value_cents ? '$' + n(Math.round(p.deal_value_cents / 100)) : 'No New MRR'}<small>{p.expected_close_date ? new Date(p.expected_close_date + 'T00:00:00').toLocaleDateString() : 'No date'}</small></span><div className={'dealHealth ' + health.tone}><div><span>{health.reason}</span><b>{health.probability}%</b></div><i><em style={{ width: health.probability + '%' }}/></i><small>{health.next}</small></div><button className="opportunityEdit" onClick={() => open(p.id)}>Edit →</button></article>; })}{visible.length === 0 && <p className="empty large">No opportunities match this search and tag.</p>}</div></section></>;
}
const n = (value: number | undefined) => new Intl.NumberFormat("en-US").format(value ?? 0);
const jsonObject = (value: unknown): Record<string, number> => { if (value && typeof value === 'object' && !Array.isArray(value))
    return value as Record<string, number>; if (typeof value === 'string')
    try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' ? parsed : {};
    }
    catch {
        return {};
    } return {}; };
const stepLabels: Record<string, string> = { tam_reuse: "Reuse client TAM", source_shortfall: "Source shortfall only", deduplicate: "Deduplicate", qualify: "Apply ICP + exclusions", enrich: "Find missing emails", verify: "Verify eligible contacts", approve_export: "Approve Smartlead-ready list" };
function ListBuilder({ data, clients, clientId, changeClient, createClient, canManage, rotateClientKey, setClientKey }: {
    data: TamData | null;
    clients: ClientWorkspace[];
    clientId: number;
    changeClient: (id: number) => void;
    createClient: () => void;
    canManage: boolean;
    rotateClientKey: () => void;
    setClientKey: (apiKey: string) => Promise<boolean>;
}) {
    const job = data?.jobs[0], m = job ? jsonObject(job.metrics_json) : null;
    const [segmentView, setSegmentView] = useState<{
        name: string;
        companies: Array<{
            id: number;
            name: string;
            domain: string;
            icp_status: string;
        }>;
    } | null>(null), [segmentLoading, setSegmentLoading] = useState(false), [apiKeyInput, setApiKeyInput] = useState('');
    const viewSegment = async (id: number) => { setSegmentLoading(true); const response = await fetch(`/api/tam/segment?clientId=${clientId}&segmentId=${id}`); if (response.ok) {
        const value = await response.json();
        setSegmentView({ name: value.segment.name, companies: value.companies });
    } setSegmentLoading(false); };
    if (!data)
        return <div className="empty large">Preparing the client TAM…</div>;
    return <div className="listBuilder">
  <section className="workspaceSelector"><div><span>CLIENT TAM WORKSPACE</span><h2>{data.client.name}</h2><p>Companies, contacts, imports and segments below belong only to this client.</p></div>{canManage && <div><select value={clientId} onChange={e => changeClient(Number(e.target.value))}>{clients.map(client => <option value={client.id} key={client.id}>{client.name} · {n(client.companies)} companies</option>)}</select><input type="password" value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} placeholder="Paste existing TAM API key" aria-label="Existing TAM API key"/><button onClick={async () => { if (await setClientKey(apiKeyInput))
        setApiKeyInput(''); }}>⌁ Save API key</button><button onClick={createClient}>＋ Create client workspace</button><button onClick={rotateClientKey}>↻ Rotate API key</button>{data.client.name.toLowerCase() !== 'venluto' && <a className="quietDanger deleteWorkspaceLink" href="#delete-workspace-confirm">Delete workspace</a>}</div>}</section>
  {canManage && data.client.name.toLowerCase() !== 'venluto' && <div id="delete-workspace-confirm" className="nativeDeleteModal" role="dialog" aria-modal="true" aria-labelledby="delete-workspace-title"><a className="nativeDeleteBackdrop" href="#" aria-label="No, keep workspace"></a><section className="credentialCard deleteWorkspaceCard"><span>REMOVE CLIENT WORKSPACE</span><h2 id="delete-workspace-title">Delete {data.client.name}?</h2><p>Are you sure you want to delete this client workspace? Its login and Claude API key will stop working. Historical data will be archived safely.</p><div className="deleteWorkspaceActions"><a className="credentialDone nativeNoButton" href="#">No</a><form method="post" action="/api/clients/delete"><input type="hidden" name="clientId" value={data.client.id}/><button type="submit" className="confirmDelete">Yes, delete</button></form></div></section></div>}
  <section className="tamHero"><div><span className="tamLabel">MASTER TAM · {data.client.name}</span><h2>{n(data.counts.companies)} companies, kept for every future offer.</h2><p>One permanent source of truth. Claude can narrow it into sub-niches, attach public evidence and save reusable segments without re-importing the TAM.</p></div><div className="tamHeroTools"><a className="tamDownload" href={`/api/tam/export?clientId=${data.client.id}`}>↓ Download Master TAM CSV</a><div className="claudeLive"><span></span><div><strong>Claude API ready</strong><small>Locked to {data.client.name}</small></div></div></div></section>
  <div className="tamStats compact"><article><small>Companies</small><strong>{n(data.counts.companies)}</strong></article><article><small>Contacts</small><strong>{n(data.counts.contacts)}</strong></article></div>
  {(data.segments?.length > 0 || data.imports?.length > 0) && <section className="tamLibrary"><div><span>SEGMENTS</span><h2>Reusable slices of this TAM</h2><div className="segmentRows">{data.segments.map(s => <article key={s.id}><div><strong>{s.name}</strong><small>Saved audience segment</small></div><b>{n(s.company_count)} companies</b><button onClick={() => viewSegment(s.id)}>View →</button></article>)}</div>{segmentLoading && <p className="empty">Loading segment companies…</p>}{segmentView && <div className="segmentPreview"><header><div><span>SEGMENT PREVIEW</span><h3>{segmentView.name}</h3></div><button onClick={() => setSegmentView(null)}>Close</button></header><div>{segmentView.companies.map(company => <article key={company.id}><strong>{company.name || company.domain}</strong><small>{company.domain}</small><em>{company.icp_status}</em></article>)}</div><small>Showing the first {n(segmentView.companies.length)} companies.</small></div>}</div><div><span>RECENT IMPORTS</span>{data.imports.slice(0, 4).map(batch => <article key={batch.id}><strong>{batch.label}</strong><small>{n(batch.received_count)} reconciled · {batch.status}</small></article>)}</div></section>}
  {job && m && <><section className="jobTop"><div><span className="readyPill">READY FOR APPROVAL</span><h2>{job.name}</h2><p>{job.broad_icp} · {job.target_titles.join(", ")}</p></div><div className="readyCount"><strong>{n(m.ready)}</strong><span>of {n(job.desired_count)} ready</span></div></section>
   <div className="reuseBanner"><div><strong>{n(m.existingReady)} reused</strong><span>from the client TAM</span></div><b>＋</b><div><strong>{n(m.shortfall)} sourced</strong><span>only to fill the gap</span></div><div className="savings"><strong>{n(m.apiCallsAvoided)} calls avoided</strong><span>${m.costAvoidedUsd} estimated provider cost saved</span></div></div>
   <section className="funnelCard"><div className="funnelHead"><div><span>JOB FUNNEL</span><h2>Every reduction has a reason.</h2></div><div><strong>{Math.floor((m.actualSeconds ?? 0) / 60)}m {(m.actualSeconds ?? 0) % 60}s</strong><small>request → ready list</small></div></div><div className="funnelSteps">{(job.steps ?? []).map((s, index) => { const losses = jsonObject(s.loss_reasons_json); return <article key={s.id}><div className="stepIndex">{index + 1}</div><div className="stepBody"><div><strong>{stepLabels[s.step_key] ?? s.step_key}</strong><span className="stepDone">✓ complete</span></div><div className="stepCounts"><b>{n(s.input_count)}</b><span>in</span><i>→</i><b>{n(s.output_count)}</b><span>out</span>{s.api_calls > 0 && <em>{n(s.api_calls)} API calls</em>}</div>{Object.keys(losses).length > 0 && <p>{Object.entries(losses).map(([reason, count]) => `${n(count)} ${reason.replaceAll('_', ' ')}`).join(" · ")}</p>}</div></article>; })}</div></section>
   <section className="exportCard"><div><span className="exportIcon">✓</span><div><strong>{n(job.export?.contact_count)} contacts approved</strong><p>Smartlead-ready list recorded. Exact contact IDs are preserved in this job; live upload is disabled.</p></div></div><button disabled>Upload disabled in demo</button></section></>}
  <section className="tamFoot"><div><strong>Claude Code API</strong><span>Authenticated, machine-readable TAM, batches, job checkpoints and export history.</span></div><code>GET /api/internal/tam</code></section>
 </div>;
}
function Integrations({ errors, retry, dismiss }: {
    errors: SyncError[];
    retry: (id: number) => void;
    dismiss: (id: number) => void;
}) { const stamp = (date: string) => { const parsed = new Date(date); return Number.isNaN(parsed.getTime()) ? 'Time unavailable' : parsed.toLocaleString(); }; return <><div className="integrationCards">{['Smartlead', 'Close', 'Cal.com'].map((name, i) => <article key={name}><span className={`health ${errors.some(e => e.provider.toLowerCase() === name.toLowerCase()) ? 'warn' : ''}`}></span><div><strong>{name}</strong><small>{errors.some(e => e.provider.toLowerCase() === name.toLowerCase()) ? 'Needs attention' : 'Webhook healthy'}</small></div><em>{i === 0 ? 'Reply ingestion' : i === 1 ? 'Prospect sync' : 'Booking reconciliation'}</em></article>)}</div><div className="tableCard"><div className="tableToolbar"><strong>Failed syncs</strong><span>Retry current failures or dismiss stale test errors</span></div>{errors.length === 0 ? <p className="empty large">No failed syncs. Everything is caught up.</p> : <div className="errorList">{errors.map(e => <article key={e.id}><span className="metricIcon red">×</span><div><strong>{e.provider} · {e.operation.replaceAll('_', ' ')}</strong><p>{e.last_error}</p><small>{e.attempts} attempts · {stamp(e.updated_at)}</small></div><div className="errorActions"><button onClick={() => retry(e.id)}>Retry safely</button><button className="dismissError" onClick={() => dismiss(e.id)}>Dismiss</button></div></article>)}</div>}</div></>; }
