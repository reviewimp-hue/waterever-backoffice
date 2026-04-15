import { useState } from "react";
import { Plus, Download, Filter, Camera, MessageCircle, Check, X } from "lucide-react";
import Badge from "../components/ui/Badge";
import AgentLogTable from "../components/AgentLogTable";

// ─── Static data ──────────────────────────────────────────────────────────────

const KPI_CARDS = [
  { label: "Alcance Total",     value: "184k",  delta: "+22.4%", up: true },
  { label: "Engajamento Médio", value: "4.8%",  delta: "+0.6pp", up: true },
  { label: "Conversão (D2C)",   value: "2.3%",  delta: "-0.2pp", up: false },
  { label: "CPL (Lead B2B)",    value: "R$ 18", delta: "-12%",   up: true },
];

const CAMPAIGNS = [
  { name: "Noir Citrus — Lançamento",  channel: "Instagram", start: "01 Abr", end: "30 Abr", budget: "R$ 2.000", impressions: "42.5k", status: "active" },
  { name: "Pilates Studio Pack",        channel: "WhatsApp",  start: "10 Abr", end: "30 Abr", budget: "R$ 800",   impressions: "6.2k",  status: "active" },
  { name: "Pure Mineral — Outono",      channel: "Instagram", start: "15 Mar", end: "31 Mar", budget: "R$ 1.500", impressions: "38.1k", status: "inactive" },
  { name: "Bergamot Sensorial",         channel: "TikTok",    start: "20 Mar", end: "10 Abr", budget: "R$ 1.200", impressions: "91.4k", status: "inactive" },
  { name: "Soft Bergamot — B2B",        channel: "LinkedIn",  start: "01 Mai", end: "31 Mai", budget: "R$ 1.000", impressions: "—",     status: "inactive" },
];

// source: "ai" = gold left border, "manual" = charcoal left border
const CONTENT_CALENDAR = [
  { date: "14 Abr", content: "Reels — rotina matinal com Noir Citrus",      channel: "Instagram", status: "active",   source: "ai" },
  { date: "17 Abr", content: "Story — bastidores de produção",               channel: "Instagram", status: "warning",  source: "manual" },
  { date: "21 Abr", content: "TikTok — desafio 7 dias de hidratação",        channel: "TikTok",    status: "inactive", source: "ai" },
  { date: "25 Abr", content: "E-mail — oferta assinatura mensal D2C",         channel: "Email",     status: "inactive", source: "manual" },
  { date: "28 Abr", content: "Caption — Pure Mineral slow morning",           channel: "Instagram", status: "inactive", source: "ai" },
];

const CALENDAR_STATUS_LABEL = {
  active:   "Aprovado",
  warning:  "Rascunho",
  inactive: "Agendado",
  draft:    "Rascunho",
};

// ─── Approval Queue data ──────────────────────────────────────────────────────

const APPROVAL_ITEMS_INIT = [
  {
    id: "aq1",
    channel: "Instagram",
    contentType: "Caption — Reels",
    sku: "WE-001",
    generatedAt: "14 Abr 09:30",
    approvalStatus: "pending",
    objective: "Brand awareness",
    tone: "Quiet luxury",
    fullContent: "The morning ritual, refined.\n\nNoir Citrus — a touch of protein, a moment of intention.\n269ml of clarity before the day begins.\n\n#WaterEver #HydrationWithIntention #QuietLuxury",
    charLimit: 2200,
  },
  {
    id: "aq2",
    channel: "WhatsApp",
    contentType: "Campaign message",
    sku: "WE-001 · WE-002",
    generatedAt: "13 Abr 18:00",
    approvalStatus: "approved",
    objective: "B2B lead nurture",
    tone: "Professional, understated",
    fullContent: "Olá,\n\nAqui é a Water Ever.\n\nGostaríamos de apresentar nossa linha premium de hidratação funcional — ideal para o perfil de clientes do seu estúdio.\n\nPositionamos como um ritual diário, não um suplemento. Nossos clientes buscam equilíbrio e elegância.\n\nPodemos agendar uma conversa rápida esta semana?",
    charLimit: 1000,
  },
  {
    id: "aq3",
    channel: "Instagram",
    contentType: "Caption — Carrossel",
    sku: "WE-002",
    generatedAt: "12 Abr 14:15",
    approvalStatus: "rejected",
    objective: "Product education",
    tone: "Sensorial, minimalist",
    fullContent: "Clarity in every sip.\n\nPure Mineral — stripped to its essence.\nWater, intention, and a quiet strength you carry through the day.\n\n#WaterEver #PureMineral #FunctionalHydration",
    charLimit: 2200,
  },
  {
    id: "aq4",
    channel: "TikTok",
    contentType: "Script — 30s",
    sku: "WE-001",
    generatedAt: "11 Abr 11:00",
    approvalStatus: "pending",
    objective: "D2C conversion",
    tone: "Elevated lifestyle",
    fullContent: "[OPENING — 0–3s]\nSlowly pour Noir Citrus. Glass surface. Morning light.\n\n[VO]\n\"Your morning routine deserves this.\"\n\n[MIDDLE — 3–20s]\nShow condensation. Hold the bottle. Minimal gestures.\n\n[VO]\n\"269ml. Protein. Intention. Nothing more.\"\n\n[CTA — 20–30s]\nBottle centre-frame. Clean white background.\n\n[VO]\n\"Water Ever. Hydration with intention.\"",
    charLimit: null,
  },
];

const STATUS_LABEL = { active: "Ativo", inactive: "Concluído", warning: "Pendente" };

const APPROVAL_STATUS_STYLE = {
  pending:  { bg: "#E8EFF6", color: "#2C5F7A", label: "Pending Review" },
  approved: { bg: "#F5EDD6", color: "#8A6820", label: "Approved" },
  rejected: { bg: "#F5F0F0", color: "#8A3030", label: "Rejected" },
  published:{ bg: "#F0EDE8", color: "#3A3838", label: "Published" },
};

const CHANNEL_ICON = {
  Instagram: <Camera size={13} style={{ color: "#3A3838" }} />,
  WhatsApp:  <MessageCircle size={13} style={{ color: "#3A3838" }} />,
  TikTok:    <span style={{ fontSize: 11, fontFamily: "DM Mono, monospace", color: "#3A3838" }}>TT</span>,
  Email:     <span style={{ fontSize: 11, fontFamily: "DM Mono, monospace", color: "#3A3838" }}>EM</span>,
};

// ─── Agent Log mock data ──────────────────────────────────────────────────────

const MKT_AGENT_LOGS = [
  { id: "mk1", agent: "content_calendar",   status: "success", input_summary: "Week of 14–20 Apr schedule request", output_summary: "12 content slots created — Instagram + TikTok",      duration: "8.1s",  timestamp: "14 Abr 08:55" },
  { id: "mk2", agent: "instagram_caption",  status: "pending", input_summary: "SKU: WE-001, objective: brand awareness", output_summary: "Caption drafted — awaiting approval",           duration: "5.4s",  timestamp: "14 Abr 09:30" },
  { id: "mk3", agent: "content_calendar",   status: "success", input_summary: "Week of 07–13 Apr schedule request", output_summary: "10 content slots created",                          duration: "7.2s",  timestamp: "07 Abr 09:00" },
  { id: "mk4", agent: "whatsapp_campaign",  status: "success", input_summary: "B2B segment — pilates/yoga leads",    output_summary: "Campaign message drafted and approved",            duration: "4.8s",  timestamp: "13 Abr 18:00" },
  { id: "mk5", agent: "instagram_caption",  status: "warning", input_summary: "SKU: WE-002, objective: education",   output_summary: "Caption generated — tone flag: slightly technical", duration: "5.1s",  timestamp: "12 Abr 14:15" },
  { id: "mk6", agent: "tiktok_script",      status: "pending", input_summary: "SKU: WE-001, format: 30s D2C",        output_summary: "Script drafted — awaiting approval",               duration: "9.3s",  timestamp: "11 Abr 11:00" },
  { id: "mk7", agent: "performance_report", status: "success", input_summary: "Weekly performance — Mar 31–Apr 06", output_summary: "Reach +22.4% · Engagement 4.8% · CPL R$ 18",       duration: "3.2s",  timestamp: "07 Abr 08:00" },
  { id: "mk8", agent: "performance_report", status: "success", input_summary: "Weekly performance — Mar 24–30",     output_summary: "Reach +18.1% · Engagement 4.2% · CPL R$ 21",       duration: "3.0s",  timestamp: "31 Mar 08:00" },
];

const MKT_AGENT_FILTERS = [
  "content_calendar", "instagram_caption", "tiktok_script",
  "whatsapp_campaign", "performance_report",
];

// ─── Approval Queue component ────────────────────────────────────────────────

function ApprovalQueue() {
  const [items, setItems]     = useState(APPROVAL_ITEMS_INIT);
  const [selectedId, setSelected] = useState(APPROVAL_ITEMS_INIT[0]?.id);
  const [editMode, setEditMode]   = useState(false);
  const [editedContent, setEditedContent] = useState({});

  const selected = items.find((i) => i.id === selectedId);

  const content = editMode && editedContent[selectedId] != null
    ? editedContent[selectedId]
    : selected?.fullContent ?? "";

  const setStatus = (id, status) => {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, approvalStatus: status } : i));
  };

  const handleApprove = () => {
    if (!window.confirm(`Approve "${selected.contentType}" and move to Content Calendar?`)) return;
    setStatus(selectedId, "approved");
    setEditMode(false);
  };
  const handleReject = () => {
    if (!window.confirm("Reject this content?")) return;
    setStatus(selectedId, "rejected");
    setEditMode(false);
  };

  return (
    <div className="grid gap-5" style={{ gridTemplateColumns: "340px 1fr" }}>
      {/* Left list */}
      <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        <div className="px-5 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Content awaiting review</p>
        </div>
        {items.map((item) => {
          const st = APPROVAL_STATUS_STYLE[item.approvalStatus] ?? APPROVAL_STATUS_STYLE.pending;
          return (
            <button
              key={item.id}
              onClick={() => { setSelected(item.id); setEditMode(false); }}
              className="w-full text-left px-5 py-4 transition-colors"
              style={{
                borderBottom: "1px solid #F0EDE8",
                background: selectedId === item.id ? "#F8F6F3" : "#FFFFFF",
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                {CHANNEL_ICON[item.channel]}
                <span className="font-sans font-medium text-we-black" style={{ fontSize: 12 }}>{item.contentType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-we-mid-gray" style={{ fontSize: 10 }}>{item.sku}</span>
                <span className="font-sans uppercase rounded" style={{ fontSize: 9, padding: "2px 7px", letterSpacing: "0.08em", background: st.bg, color: st.color }}>{st.label}</span>
              </div>
              <p className="font-sans text-we-mid-gray mt-0.5" style={{ fontSize: 10 }}>{item.generatedAt}</p>
            </button>
          );
        })}
      </div>

      {/* Right preview */}
      {selected ? (
        <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0" }}>
          {/* Header */}
          <div className="px-6 py-5 flex items-start justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <div>
              <div className="flex items-center gap-2 mb-1">
                {CHANNEL_ICON[selected.channel]}
                <p className="font-sans font-medium text-we-black" style={{ fontSize: 14 }}>{selected.contentType}</p>
              </div>
              <div className="flex gap-3">
                <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>SKU: <span className="font-mono">{selected.sku}</span></span>
                <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>Objective: {selected.objective}</span>
                <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>Tone: {selected.tone}</span>
              </div>
            </div>
            <span className="font-sans uppercase rounded" style={{ fontSize: 9, padding: "3px 10px", letterSpacing: "0.08em", background: APPROVAL_STATUS_STYLE[selected.approvalStatus]?.bg, color: APPROVAL_STATUS_STYLE[selected.approvalStatus]?.color }}>
              {APPROVAL_STATUS_STYLE[selected.approvalStatus]?.label}
            </span>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            {editMode ? (
              <textarea
                className="w-full font-sans text-we-charcoal rounded-md p-4 resize-none"
                style={{ fontSize: 13, border: "1.5px solid #C9A84C", background: "#FEFCF8", minHeight: 200, outline: "none", lineHeight: 1.7 }}
                value={content}
                onChange={(e) => setEditedContent((prev) => ({ ...prev, [selectedId]: e.target.value }))}
              />
            ) : (
              <pre
                className="font-sans text-we-charcoal rounded-md p-4 whitespace-pre-wrap"
                style={{ fontSize: 13, background: "#F8F6F3", border: "1px solid #E8E5E0", lineHeight: 1.7 }}
              >
                {content}
              </pre>
            )}

            {/* Char count */}
            {selected.charLimit && (
              <p className="font-sans text-we-mid-gray mt-2 text-right" style={{ fontSize: 11 }}>
                {content.length} / {selected.charLimit} characters
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="px-6 pb-5">
            {selected.approvalStatus === "pending" ? (
              <div className="flex items-center gap-4">
                <button
                  onClick={handleApprove}
                  className="inline-flex items-center gap-2 font-sans font-medium rounded"
                  style={{ fontSize: 12, padding: "8px 22px", background: "#C9A84C", color: "#111110" }}
                >
                  <Check size={13} /> Approve
                </button>
                {!editMode && (
                  <button
                    onClick={() => setEditMode(true)}
                    className="inline-flex items-center gap-1.5 font-sans text-we-charcoal rounded hover:bg-we-warm-white transition-colors"
                    style={{ fontSize: 12, padding: "8px 16px", border: "1px solid #E8E5E0" }}
                  >
                    Edit
                  </button>
                )}
                {editMode && (
                  <button
                    onClick={() => { setEditMode(false); handleApprove(); }}
                    className="inline-flex items-center gap-1.5 font-sans rounded transition-colors"
                    style={{ fontSize: 12, padding: "8px 16px", border: "1px solid #C9A84C", color: "#8A6820" }}
                  >
                    Save &amp; Approve
                  </button>
                )}
                <button
                  onClick={handleReject}
                  className="inline-flex items-center gap-1.5 font-sans"
                  style={{ fontSize: 12, color: "#8A3030" }}
                >
                  <X size={12} /> Reject
                </button>
              </div>
            ) : (
              <p className="font-sans text-we-mid-gray" style={{ fontSize: 12 }}>
                {selected.approvalStatus === "approved"
                  ? "✓ Approved — item added to Content Calendar"
                  : "✗ Rejected — item will not be published"}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-we-pure-white rounded-md flex items-center justify-center" style={{ border: "1px solid #E8E5E0", minHeight: 300 }}>
          <p className="font-display font-light text-we-mid-gray" style={{ fontSize: 18 }}>Select an item to preview</p>
        </div>
      )}
    </div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TABS = [
  { id: "overview",        label: "Overview" },
  { id: "calendar",        label: "Calendário" },
  { id: "agent_log",       label: "Agent Log" },
  { id: "approval_queue",  label: "Approval Queue" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function Marketing() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">Marketing</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Campanhas, conteúdo e performance — Water Ever
          </p>
        </div>
        <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded">
          <Plus size={13} /> Nova Campanha
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              activeTab === t.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {KPI_CARDS.map((k) => (
          <div key={k.label} className="bg-we-pure-white rounded-md px-5 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{k.label}</p>
            <p className="font-display font-light text-3xl text-we-black">{k.value}</p>
            <p className={`font-sans text-xs mt-2 ${k.up ? "text-[#8A6820]" : "text-[#8A3030]"}`}>{k.delta}</p>
          </div>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === "overview" && (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Campanhas</p>
            <div className="flex gap-2">
              <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                <Filter size={13} /> Filtrar
              </button>
              <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                <Download size={13} />
              </button>
            </div>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Campanha", "Canal", "Período", "Budget", "Impressões", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CAMPAIGNS.map((c, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-sans text-sm font-medium text-we-black">{c.name}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{c.channel}</td>
                  <td className="px-6 py-4 font-sans text-xs text-we-gray">{c.start} – {c.end}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-black">{c.budget}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-charcoal">{c.impressions}</td>
                  <td className="px-6 py-4"><Badge status={c.status} label={STATUS_LABEL[c.status]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Calendar tab */}
      {activeTab === "calendar" && (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Calendário de Conteúdo — Abril 2026</p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: "#C9A84C" }} />
                <span className="font-sans text-we-mid-gray" style={{ fontSize: 10 }}>AI Generated</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: "#3A3838" }} />
                <span className="font-sans text-we-mid-gray" style={{ fontSize: 10 }}>Manual</span>
              </div>
            </div>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Data", "Conteúdo", "Canal", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONTENT_CALENDAR.map((item, i) => (
                <tr
                  key={i}
                  className="hover:bg-we-soft-white transition-colors"
                  style={{
                    borderTop: "1px solid #E8E5E0",
                    borderLeft: `3px solid ${item.source === "ai" ? "#C9A84C" : "#3A3838"}`,
                  }}
                >
                  <td className="px-6 py-4 font-mono text-sm text-we-charcoal">{item.date}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-black">{item.content}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{item.channel}</td>
                  <td className="px-6 py-4"><Badge status={item.status} label={CALENDAR_STATUS_LABEL[item.status] ?? item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Agent Log tab */}
      {activeTab === "agent_log" && (
        <AgentLogTable logs={MKT_AGENT_LOGS} department="marketing" agentFilters={MKT_AGENT_FILTERS} />
      )}

      {/* Approval Queue tab */}
      {activeTab === "approval_queue" && <ApprovalQueue />}
    </div>
  );
}
