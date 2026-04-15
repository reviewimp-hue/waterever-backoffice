import { useState } from "react";
import { Download } from "lucide-react";
import AgentLogTable from "../components/AgentLogTable";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";

// ─── Data ────────────────────────────────────────────────────────────────────

const PL_ROWS = [
  { metric: "Receita Bruta",          oct: "R$ 124.5k",  nov: "R$ 156.2k",  dec: "R$ 198.4k",  q3: "R$ 479.1k" },
  { metric: "Devoluções / Descontos", oct: "(R$ 12.4k)", nov: "(R$ 14.1k)", dec: "(R$ 22.8k)", q3: "(R$ 49.3k)" },
  { metric: "Receita Líquida",        oct: "R$ 112.1k",  nov: "R$ 142.1k",  dec: "R$ 175.6k",  q3: "R$ 429.8k", highlight: true },
  { metric: "CMV",                    oct: "(R$ 44.2k)", nov: "(R$ 58.4k)", dec: "(R$ 71.1k)", q3: "(R$ 173.7k)" },
  { metric: "Despesas Operacionais",  oct: "(R$ 22.5k)", nov: "(R$ 24.8k)", dec: "(R$ 26.4k)", q3: "(R$ 73.7k)" },
  { metric: "EBITDA",                 oct: "R$ 45.4k",   nov: "R$ 58.9k",   dec: "R$ 78.1k",   q3: "R$ 182.4k", highlight: true, gold: true },
];

const KPI_CARDS = [
  { label: "Taxa de Recompra", value: "68.4%",    delta: "+12% a.a.", up: true },
  { label: "CAC",              value: "R$ 84,20", delta: "+4%",       up: false },
  { label: "Ticket Médio",     value: "R$ 412",   delta: "+22%",      up: true },
];

const BATCHES = [
  { batch: "WE-001-A", desc: "Noir Citrus 269ml",   cost: "R$ 1,80/un", stock: "8.400 un" },
  { batch: "WE-002-C", desc: "Pure Mineral 269ml",  cost: "R$ 1,65/un", stock: "5.200 un" },
  { batch: "WE-003-F", desc: "Soft Bergamot 269ml", cost: "R$ 1,90/un", stock: "3.100 un" },
];

// Chart data
const COST_TREND = [
  { month: "Jul", custo: 1.62 },
  { month: "Ago", custo: 1.65 },
  { month: "Set", custo: 1.70 },
  { month: "Out", custo: 1.74 },
  { month: "Nov", custo: 1.78 },
  { month: "Dez", custo: 1.80 },
  { month: "Jan", custo: 1.77 },
  { month: "Fev", custo: 1.82 },
  { month: "Mar", custo: 1.85 },
  { month: "Abr", custo: 1.88 },
];

const CHANNEL_BAR = [
  { canal: "B2B",         receita: 221 },
  { canal: "D2C",         receita: 96  },
  { canal: "Assinatura",  receita: 58  },
  { canal: "WhatsApp",    receita: 34  },
  { canal: "Instagram",   receita: 20  },
];

const CASH_FLOW_AREA = [
  { periodo: "Hoje",    acumulado: 0 },
  { periodo: "15d",     acumulado: 44 },
  { periodo: "30d",     acumulado: 133 },
  { periodo: "45d",     acumulado: 152 },
  { periodo: "60d",     acumulado: 175 },
  { periodo: "75d",     acumulado: 198 },
  { periodo: "90d",     acumulado: 233 },
];

// ─── Shared tooltip ───────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label, prefix = "", suffix = "" }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #E8E5E0", borderRadius: 4, padding: "8px 12px", fontFamily: "DM Sans, sans-serif", fontSize: 12 }}>
      <p style={{ color: "#B0ADA8", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em", fontSize: 10 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color ?? "#111110" }}>
          {p.name}: {prefix}{typeof p.value === "number" ? p.value.toLocaleString("pt-BR") : p.value}{suffix}
        </p>
      ))}
    </div>
  );
};

const AXIS_STYLE = { fontFamily: "DM Sans, sans-serif", fontSize: 11, fill: "#B0ADA8" };
const GRID_STYLE = { stroke: "#E5E2DD", strokeDasharray: "0" };

// ─── Agent Log mock data ──────────────────────────────────────────────────────

const FIN_AGENT_LOGS = [
  { id: "fi1",  agent: "cogs_tracker",           status: "success", input_summary: "Daily COGS scan — all SKUs",               output_summary: "WE-002 margin 58.2% · WE-001 margin 62.1% · WE-003 margin 55.8%",   duration: "4.1s",  timestamp: "14 Abr 08:00", output_json: { WE001: 0.621, WE002: 0.582, WE003: 0.558 } },
  { id: "fi2",  agent: "cogs_tracker",           status: "success", input_summary: "Daily COGS scan — all SKUs",               output_summary: "All SKUs within target margin range",                                duration: "3.8s",  timestamp: "13 Abr 08:00" },
  { id: "fi3",  agent: "revenue_consolidator",   status: "success", input_summary: "Weekly revenue — Apr 7–13",                output_summary: "R$ 54.2k consolidated · B2B 64% · D2C 36%",                         duration: "6.2s",  timestamp: "13 Abr 09:00" },
  { id: "fi4",  agent: "cogs_tracker",           status: "warning", input_summary: "Daily COGS scan — all SKUs",               output_summary: "WE-003 margin dropped to 54.1% — below 55% floor",                  duration: "4.0s",  timestamp: "12 Abr 08:00" },
  { id: "fi5",  agent: "cashflow_projection",    status: "success", input_summary: "90-day projection — Apr 14 baseline",      output_summary: "Projected cash R$ 233k at day 90 — positive trajectory",            duration: "7.4s",  timestamp: "14 Abr 07:00" },
  { id: "fi6",  agent: "pl_report",              status: "success", input_summary: "Q1 2026 P&L consolidation",                output_summary: "EBITDA R$ 182.4k · Margin 42.4% · Report PDF exported",             duration: "12.1s", timestamp: "01 Abr 09:00" },
  { id: "fi7",  agent: "revenue_consolidator",   status: "success", input_summary: "Weekly revenue — Mar 31–Apr 6",            output_summary: "R$ 51.8k consolidated",                                              duration: "5.9s",  timestamp: "06 Abr 09:00" },
  { id: "fi8",  agent: "pl_report",              status: "success", input_summary: "Q3 2024 P&L consolidation",                output_summary: "EBITDA R$ 182.4k · Report PDF exported",                            duration: "11.8s", timestamp: "01 Jan 09:00" },
];

const FIN_AGENT_FILTERS = ["cogs_tracker", "revenue_consolidator", "pl_report", "cashflow_projection"];

const FIN_TABS = [
  { id: "overview",  label: "Overview" },
  { id: "agent_log", label: "Agent Log" },
];

// ─── Component ───────────────────────────────────────────────────────────────
export default function Finance() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-widest text-we-black">Finance</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Q3 2024 · Out 1 – Dez 31
          </p>
        </div>
        <button
          className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase text-we-charcoal px-5 py-2.5 rounded hover:bg-we-warm-white transition-colors"
          style={{ border: "1px solid #E8E5E0" }}
        >
          <Download size={14} />
          Exportar PDF
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {FIN_TABS.map((t) => (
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

      {activeTab === "agent_log" && (
        <AgentLogTable logs={FIN_AGENT_LOGS} department="finance" agentFilters={FIN_AGENT_FILTERS} />
      )}

      {activeTab === "overview" && (<>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-4">
        {KPI_CARDS.map((k) => (
          <div key={k.label} className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{k.label}</p>
            <p className="font-display font-light text-3xl text-we-black">{k.value}</p>
            <p className={`font-sans text-xs mt-2 ${k.up ? "text-[#8A6820]" : "text-[#8A3030]"}`}>{k.delta}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-5">
        {/* Cost trend — LineChart gold */}
        <div className="bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Custo Médio Ponderado (R$/un)
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={COST_TREND} margin={{ top: 0, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis domain={[1.55, 1.95]} tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip prefix="R$ " />} />
              <Line type="monotone" dataKey="custo" name="Custo" stroke="#C9A84C" strokeWidth={2} dot={{ r: 3, fill: "#C9A84C", strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue by channel — BarChart */}
        <div className="bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Receita por Canal (R$ mil)
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={CHANNEL_BAR} margin={{ top: 0, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="canal" tick={{ ...AXIS_STYLE, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip suffix=" k" />} />
              <Bar dataKey="receita" name="Receita" fill="#111110" radius={[2, 2, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Cash flow projection — AreaChart */}
        <div className="bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Projeção de Caixa (R$ mil)
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={CASH_FLOW_AREA} margin={{ top: 0, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="cashGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#C9A84C" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="periodo" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip prefix="R$ " suffix=" k" />} />
              <Area type="monotone" dataKey="acumulado" name="Caixa acumulado" stroke="#C9A84C" strokeWidth={1.5} fill="url(#cashGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* P&L Table */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">
          Demonstração de Resultado (P&amp;L)
        </p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Métrica", "Outubro", "Novembro", "Dezembro", "Q3 Total"].map((h) => (
                  <th key={h} className={`px-6 py-3 font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium ${h === "Métrica" ? "text-left" : "text-right"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PL_ROWS.map((row, i) => (
                <tr
                  key={i}
                  style={{
                    borderTop: "1px solid #E8E5E0",
                    background: row.gold ? "#F5EDD6" : row.highlight ? "#F8F6F3" : "#FFFFFF",
                  }}
                >
                  <td className={`px-6 py-4 font-sans text-sm ${row.gold ? "text-[#8A6820] font-medium" : "text-we-charcoal"}`}>
                    {row.metric}
                  </td>
                  {[row.oct, row.nov, row.dec, row.q3].map((val, j) => (
                    <td key={j} className={`px-6 py-4 text-right font-mono text-sm ${row.gold ? "text-[#8A6820] font-medium" : val?.startsWith("(") ? "text-[#8A3030]" : "text-we-black"}`}>
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Batches */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">
          Lotes Ativos — Custo por SKU
        </p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Lote", "SKU / Descrição", "Custo unitário", "Estoque"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {BATCHES.map((b, i) => (
                <tr key={i} style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{b.batch}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-charcoal">{b.desc}</td>
                  <td className="px-6 py-4 font-mono text-sm text-we-black">{b.cost}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{b.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase text-right">
        Última atualização: Dez 18, 2024 · Water Ever Finance
      </p>
      </>)}
    </div>
  );
}
