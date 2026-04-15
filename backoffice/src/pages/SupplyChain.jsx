import { useState } from "react";
import { Plus, Download, Filter, ChevronDown } from "lucide-react";
import Badge from "../components/ui/Badge";
import AgentLogTable from "../components/AgentLogTable";

// ─── Static data ──────────────────────────────────────────────────────────────

const METRICS = [
  { label: "Velocidade de Embalagem", value: "2.4 dias", sub: "média por lote" },
  { label: "Índice de Pureza",        value: "99.8%",    sub: "controle de qualidade" },
  { label: "Parceiros Logísticos",    value: "14",       sub: "ativos no Brasil" },
];

const CRITICAL_SKU = {
  name: "Noir Citrus — 269ml",
  sku: "WE-001",
  stock: 240,
  capacity: 12000,
  status: "Estoque Crítico",
  nextBatch: "12 Mai",
  leadTime: "14 dias",
};

const INVENTORY = [
  { name: "Noir Citrus 269ml",    sku: "WE-001", stock: 240,   pct: 2,  status: "error" },
  { name: "Pure Mineral 269ml",   sku: "WE-002", stock: 4900,  pct: 41, status: "warning" },
  { name: "Soft Bergamot 269ml",  sku: "WE-003", stock: 8400,  pct: 70, status: "active" },
];

const MOVEMENT_HISTORY = [
  { date: "14 Abr 2026", sku: "WE-001", type: "OUT",        qty: 120,  reason: "B2B order — Studio Move Pilates", actor: "order_tracker" },
  { date: "13 Abr 2026", sku: "WE-002", type: "IN",         qty: 2000, reason: "Batch WE-002-091 received",       actor: "copacker_log" },
  { date: "12 Abr 2026", sku: "WE-003", type: "OUT",        qty: 60,   reason: "B2B order — Wellness Club SP",    actor: "order_tracker" },
  { date: "11 Abr 2026", sku: "WE-001", type: "ADJUSTMENT", qty: -18,  reason: "Damaged units removed on QC",     actor: "Egídio M." },
  { date: "10 Abr 2026", sku: "WE-002", type: "OUT",        qty: 240,  reason: "D2C dispatch — April cohort",     actor: "order_tracker" },
  { date: "08 Abr 2026", sku: "WE-003", type: "IN",         qty: 5000, reason: "Batch WE-003-090 received",       actor: "copacker_log" },
];

const MOVEMENT_TYPE_STYLE = {
  IN:         { bg: "#F5EDD6", color: "#8A6820" },
  OUT:        { bg: "#F0EDE8", color: "#3A3838" },
  ADJUSTMENT: { bg: "#F8F6F3", color: "#B0ADA8" },
};

const ALERT_HISTORY = [
  { type: "Low stock",      sku: "WE-001", triggered: "14 Abr 08:00", resolved: true,  action: "Draft PO created" },
  { type: "Critical stock", sku: "WE-001", triggered: "13 Abr 23:50", resolved: false, action: "Alert sent — no WhatsApp session" },
  { type: "Low stock",      sku: "WE-003", triggered: "10 Abr 08:00", resolved: true,  action: "Batch WE-003-090 ordered" },
  { type: "Expiry risk",    sku: "WE-002", triggered: "05 Abr 08:00", resolved: true,  action: "Discounted batch allocated to D2C" },
  { type: "Low stock",      sku: "WE-002", triggered: "01 Abr 08:00", resolved: true,  action: "Reorder placed via copacker" },
];

const PRODUCTION_STATUS_LABEL = { scheduled: "Agendado", inprogress: "Em Progresso", completed: "Concluído", cancelled: "Cancelado" };
const PRODUCTION_STATUS_BADGE = { scheduled: "inactive", inprogress: "warning", completed: "active", cancelled: "error" };

const PRODUCTION = [
  { batch: "WE-001-092", sku: "WE-001", desc: "Noir Citrus",    qty: 12000, date: "12 Mai 2026", prodStatus: "scheduled",  plannedUnits: 12000, actualUnits: null,  rejections: null  },
  { batch: "WE-002-091", sku: "WE-002", desc: "Pure Mineral",   qty: 8000,  date: "28 Abr 2026", prodStatus: "inprogress", plannedUnits: 8000,  actualUnits: null,  rejections: null  },
  { batch: "WE-003-090", sku: "WE-003", desc: "Soft Bergamot",  qty: 10000, date: "30 Mar 2026", prodStatus: "completed",  plannedUnits: 10000, actualUnits: 9840,  rejections: 160   },
  { batch: "WE-001-089", sku: "WE-001", desc: "Noir Citrus",    qty: 12000, date: "15 Mar 2026", prodStatus: "completed",  plannedUnits: 12000, actualUnits: 11960, rejections: 40    },
];

// ─── Agent Log mock data ──────────────────────────────────────────────────────

const SC_AGENT_LOGS = [
  { id: "sc1",  agent: "inventory_tracker",    status: "warning",  input_summary: "Daily stock scan — all SKUs",                    output_summary: "WE-001 below threshold; draft PO created",     duration: "4.2s",  timestamp: "14 Abr 09:14" },
  { id: "sc2",  agent: "low_stock_alert",       status: "failed",   input_summary: "WE-001 stock = 240 un",                          output_summary: "WhatsApp dispatch failed — no active session",  duration: "1.1s",  timestamp: "13 Abr 23:50" },
  { id: "sc3",  agent: "inventory_tracker",    status: "success",  input_summary: "Daily stock scan — all SKUs",                    output_summary: "All SKUs within normal range",                  duration: "3.8s",  timestamp: "13 Abr 09:00" },
  { id: "sc4",  agent: "copacker_log",         status: "success",  input_summary: "Batch WE-002-091 status check",                  output_summary: "Batch in production — 62% complete",           duration: "2.1s",  timestamp: "12 Abr 14:30" },
  { id: "sc5",  agent: "expiry_monitor",       status: "warning",  input_summary: "Expiry scan — WE-002 batches",                   output_summary: "Batch 002-089 expires in 18 days — flagged",    duration: "5.3s",  timestamp: "12 Abr 09:00" },
  { id: "sc6",  agent: "production_scheduler", status: "success",  input_summary: "WE-001 reorder triggered",                       output_summary: "WE-001-092 batch scheduled for 12 May",         duration: "6.7s",  timestamp: "11 Abr 10:05" },
  { id: "sc7",  agent: "supplier_tracker",     status: "success",  input_summary: "Weekly supplier check",                          output_summary: "All 3 active suppliers — on schedule",         duration: "3.2s",  timestamp: "11 Abr 08:00" },
  { id: "sc8",  agent: "inventory_tracker",    status: "success",  input_summary: "Daily stock scan — all SKUs",                    output_summary: "All SKUs within normal range",                  duration: "3.9s",  timestamp: "11 Abr 09:00" },
  { id: "sc9",  agent: "copacker_log",         status: "success",  input_summary: "Batch WE-003-090 completion check",              output_summary: "9,840 units received; 160 rejected on QC",     duration: "2.4s",  timestamp: "30 Mar 16:00" },
  { id: "sc10", agent: "low_stock_alert",       status: "success",  input_summary: "WE-003 stock = 480 un",                          output_summary: "Alert sent — reorder initiated",               duration: "0.9s",  timestamp: "28 Mar 08:30" },
];

const SC_AGENT_FILTERS = [
  "inventory_tracker", "low_stock_alert", "expiry_monitor",
  "production_scheduler", "copacker_log", "supplier_tracker",
];

const SC_AGENTS_FOR_RUN = [
  "inventory_tracker", "low_stock_alert", "expiry_monitor",
  "production_scheduler", "copacker_log", "supplier_tracker",
];

// ─── Sub-sections ─────────────────────────────────────────────────────────────

function Inventory() {
  return (
    <div className="space-y-8">
      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        {METRICS.map((m) => (
          <div key={m.label} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{m.label}</p>
            <p className="font-display font-light text-3xl text-we-black">{m.value}</p>
            <p className="font-sans text-xs text-we-mid-gray mt-2">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Inventory Table */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Inventário Global</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["SKU", "Produto", "Estoque (un)", "Ocupação", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INVENTORY.map((item, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{item.sku}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-black">{item.name}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-black">{item.stock.toLocaleString("pt-BR")}</td>
                  <td className="px-6 py-4 w-40">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-we-light-gray rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${item.pct}%`, background: item.pct < 10 ? "#8A3030" : item.pct < 50 ? "#8A6820" : "#3A3838" }} />
                      </div>
                      <span className="font-mono text-xs text-we-gray">{item.pct}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge status={item.status} label={item.status === "error" ? "Crítico" : item.status === "warning" ? "Atenção" : "OK"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Movement History */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Movement History</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Date", "SKU", "Type", "Quantity", "Reason", "Agent / User"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MOVEMENT_HISTORY.map((m, i) => {
                const ts = MOVEMENT_TYPE_STYLE[m.type] ?? {};
                return (
                  <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", height: 52 }}>
                    <td className="px-6 py-3 font-sans text-xs text-we-gray whitespace-nowrap">{m.date}</td>
                    <td className="px-6 py-3 font-mono text-xs text-we-charcoal">{m.sku}</td>
                    <td className="px-6 py-3">
                      <span className="font-sans font-medium uppercase rounded" style={{ fontSize: 9, padding: "2px 8px", letterSpacing: "0.08em", background: ts.bg, color: ts.color }}>
                        {m.type}
                      </span>
                    </td>
                    <td className="px-6 py-3 font-mono text-sm text-we-black">{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                    <td className="px-6 py-3 font-sans text-xs text-we-gray">{m.reason}</td>
                    <td className="px-6 py-3 font-mono text-xs text-we-mid-gray">{m.actor}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Alert History */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Alert History</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Alert type", "SKU", "Triggered at", "Resolved", "Action taken"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALERT_HISTORY.map((a, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0", height: 52 }}>
                  <td className="px-6 py-3 font-sans text-sm text-we-charcoal">{a.type}</td>
                  <td className="px-6 py-3 font-mono text-xs text-we-charcoal">{a.sku}</td>
                  <td className="px-6 py-3 font-sans text-xs text-we-gray whitespace-nowrap">{a.triggered}</td>
                  <td className="px-6 py-3">
                    <Badge status={a.resolved ? "active" : "error"} label={a.resolved ? "Yes" : "No"} />
                  </td>
                  <td className="px-6 py-3 font-sans text-xs text-we-gray">{a.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Production() {
  return (
    <div className="space-y-8">
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Calendário de Produção</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Lote", "SKU", "Produto", "Quantidade", "Data Produção", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PRODUCTION.map((p, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{p.batch}</td>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{p.sku}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-black">{p.desc}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{p.qty.toLocaleString("pt-BR")} un</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-charcoal">{p.date}</td>
                  <td className="px-6 py-4">
                    <Badge status={PRODUCTION_STATUS_BADGE[p.prodStatus]} label={PRODUCTION_STATUS_LABEL[p.prodStatus]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Yield Reports for completed batches */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Yield Reports</p>
        <div className="grid grid-cols-2 gap-4">
          {PRODUCTION.filter((p) => p.prodStatus === "completed").map((p) => {
            const yieldPct = p.actualUnits ? ((p.actualUnits / p.plannedUnits) * 100).toFixed(1) : null;
            return (
              <div key={p.batch} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-sans font-medium text-we-black" style={{ fontSize: 13 }}>{p.desc} — {p.batch}</p>
                    <p className="font-sans text-we-gray mt-0.5" style={{ fontSize: 11 }}>{p.date}</p>
                  </div>
                  <Badge status="active" label="Concluído" />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">Planned</p>
                    <p className="font-display font-light text-2xl text-we-black">{p.plannedUnits.toLocaleString("pt-BR")}</p>
                  </div>
                  <div>
                    <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">Actual</p>
                    <p className="font-display font-light text-2xl text-we-black">{p.actualUnits?.toLocaleString("pt-BR")}</p>
                  </div>
                  <div>
                    <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-1">Rejections</p>
                    <p className="font-display font-light text-2xl" style={{ color: "#8A3030" }}>{p.rejections?.toLocaleString("pt-BR")}</p>
                  </div>
                </div>
                {yieldPct && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Yield</p>
                      <span className="font-mono text-xs" style={{ color: Number(yieldPct) >= 98 ? "#8A6820" : "#8A3030" }}>{yieldPct}%</span>
                    </div>
                    <div className="h-1.5 bg-we-light-gray rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${yieldPct}%`, background: Number(yieldPct) >= 98 ? "#C9A84C" : "#8A3030" }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function AgentLogTab() {
  const [runOpen, setRunOpen] = useState(false);

  const handleRun = (agent) => {
    setRunOpen(false);
    if (!window.confirm(`Run agent "${agent}" now?`)) return;
    alert(`Agent "${agent}" queued.`);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{SC_AGENT_LOGS.length}</span> executions logged
        </p>
        <div className="relative">
          <button
            onClick={() => setRunOpen((o) => !o)}
            className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded"
          >
            Run agent <ChevronDown size={12} />
          </button>
          {runOpen && (
            <div className="absolute right-0 top-full mt-1 bg-we-pure-white rounded-md z-20 min-w-max" style={{ border: "1px solid #E8E5E0" }}>
              {SC_AGENTS_FOR_RUN.map((a) => (
                <button
                  key={a}
                  onClick={() => handleRun(a)}
                  className="w-full text-left px-5 py-2.5 font-mono text-xs text-we-charcoal hover:bg-we-soft-white transition-colors"
                  style={{ fontSize: 12 }}
                >
                  {a}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <AgentLogTable logs={SC_AGENT_LOGS} department="supply_chain" agentFilters={SC_AGENT_FILTERS} />
    </div>
  );
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

const TABS = [
  { id: "inventory",   label: "Inventory" },
  { id: "production",  label: "Production" },
  { id: "agent_log",   label: "Agent Log" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function SupplyChain() {
  const [activeTab, setActiveTab] = useState("inventory");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">Supply Chain</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Estoque, produção e logística — Water Ever
          </p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2.5 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
            <Filter size={13} /> Filtrar
          </button>
          <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 py-2.5 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
            <Download size={13} />
          </button>
          <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded">
            <Plus size={13} /> Novo Lote
          </button>
        </div>
      </div>

      {/* Critical alert */}
      <div className="bg-we-pure-white rounded-md px-6 py-5 flex items-center gap-6" style={{ border: "1.5px solid #E8D5A0" }}>
        <div className="w-2 h-12 rounded bg-[#8A3030] shrink-0" />
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <p className="font-sans text-sm font-medium text-we-black">{CRITICAL_SKU.name}</p>
            <Badge status="error" label={CRITICAL_SKU.status} />
          </div>
          <p className="font-sans text-xs text-we-gray">
            SKU: <span className="font-mono">{CRITICAL_SKU.sku}</span> ·
            Estoque atual: <span className="font-medium text-[#8A3030]">{CRITICAL_SKU.stock.toLocaleString("pt-BR")} un</span> de {CRITICAL_SKU.capacity.toLocaleString("pt-BR")} ·
            Próximo lote: {CRITICAL_SKU.nextBatch} · Lead time: {CRITICAL_SKU.leadTime}
          </p>
        </div>
        <button className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded whitespace-nowrap" style={{ border: "1px solid #E8E5E0" }}>
          Solicitar Reposição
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

      {/* Tab content */}
      {activeTab === "inventory"  && <Inventory />}
      {activeTab === "production" && <Production />}
      {activeTab === "agent_log"  && <AgentLogTab />}

      <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase text-right">
        Water Ever Supply Chain · v4.2.0
      </p>
    </div>
  );
}
