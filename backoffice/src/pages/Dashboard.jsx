import Badge from "../components/ui/Badge";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, LineChart, BarChart, Legend,
} from "recharts";

// ─── Data ────────────────────────────────────────────────────────────────────

const KPI_CARDS = [
  { label: "Receita Total",        value: "R$ 1,2M",   delta: "+12.4%",  up: true },
  { label: "Ticket Médio",         value: "R$ 84,50",  delta: "+2.1%",   up: true },
  { label: "Total de Pedidos",     value: "14.200",    delta: "+8.9%",   up: true },
  { label: "Margem (R$)",          value: "R$ 420k",   delta: "Estável", up: null },
  { label: "Margem %",             value: "35,0%",     delta: "-1.2pp",  up: false },
  { label: "Volume Produzido",     value: "850 kL",    delta: "+5.5%",   up: true },
];

const REVENUE_ORDERS = [
  { month: "Out", receita: 112, pedidos: 1820 },
  { month: "Nov", receita: 142, pedidos: 2140 },
  { month: "Dez", receita: 176, pedidos: 2680 },
  { month: "Jan", receita: 158, pedidos: 2320 },
  { month: "Fev", receita: 194, pedidos: 2910 },
  { month: "Mar", receita: 221, pedidos: 3240 },
  { month: "Abr", receita: 198, pedidos: 3050 },
];

const CHANNEL_DATA = [
  { name: "B2B Pilates / Yoga", value: 28 },
  { name: "B2B Cafés",          value: 18 },
  { name: "E-commerce",         value: 22 },
  { name: "WhatsApp",           value: 14 },
  { name: "Instagram",          value: 10 },
  { name: "TikTok",             value: 8  },
];
const CHANNEL_COLORS = ["#111110", "#C9A84C", "#3A3838", "#B0ADA8", "#E8D5A0", "#F0EDE8"];

const MONTHLY_TRENDS = [
  { month: "Out", producao: 95,  receita: 112, custo: 44 },
  { month: "Nov", producao: 118, receita: 142, custo: 58 },
  { month: "Dez", producao: 142, receita: 176, custo: 71 },
  { month: "Jan", producao: 128, receita: 158, custo: 62 },
  { month: "Fev", producao: 155, receita: 194, custo: 78 },
  { month: "Mar", producao: 174, receita: 221, custo: 89 },
  { month: "Abr", producao: 160, receita: 198, custo: 81 },
];

const REGION_DATA = [
  { regiao: "São Paulo",  b2b: 68, d2c: 42 },
  { regiao: "Rio",        b2b: 32, d2c: 28 },
  { regiao: "Sul",        b2b: 24, d2c: 18 },
  { regiao: "Nordeste",   b2b: 14, d2c: 9  },
  { regiao: "Outros",     b2b: 8,  d2c: 5  },
];

const INVENTORY_ALERTS = [
  { sku: "WE-001", name: "Noir Citrus 269ml",   available: 240,  reorder: 500, status: "error" },
  { sku: "WE-002", name: "Pure Mineral 269ml",  available: 1240, reorder: 800, status: "warning" },
  { sku: "WE-003", name: "Soft Bergamot 269ml", available: 450,  reorder: 600, status: "warning" },
];

const EXECUTION_LOG = [
  { task: "Aprovar Roadmap de Produção Q4",      due: "Amanhã",        priority: "high" },
  { task: "Revisar Fluxo de Automação WhatsApp", due: "Concluído",     priority: "done" },
  { task: "Onboarding — Estúdio Pilates Forma",  due: "Alta Prioridade", priority: "high" },
  { task: "Enviar proposta B2B — Café Ritual",   due: "Esta semana",   priority: "medium" },
];

// ─── Tooltip customizado ──────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label, prefix = "", suffix = "" }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#fff", border: "1px solid #E8E5E0", borderRadius: 4, padding: "8px 12px", fontFamily: "DM Sans, sans-serif", fontSize: 12 }}>
      <p style={{ color: "#B0ADA8", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em", fontSize: 10 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color ?? "#111110", marginBottom: 2 }}>
          {p.name}: {prefix}{typeof p.value === "number" ? p.value.toLocaleString("pt-BR") : p.value}{suffix}
        </p>
      ))}
    </div>
  );
};

const AXIS_STYLE = { fontFamily: "DM Sans, sans-serif", fontSize: 11, fill: "#B0ADA8" };
const GRID_STYLE = { stroke: "#E5E2DD", strokeDasharray: "0" };

// ─── Component ───────────────────────────────────────────────────────────────
export default function Dashboard() {
  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="font-display font-light text-3xl tracking-widest text-we-black">
          Dashboard
        </h1>
        <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
          Visão geral operacional — Water Ever
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-6 gap-3">
        {KPI_CARDS.map((kpi) => (
          <div key={kpi.label} className="bg-we-pure-white rounded-md px-4 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3 leading-tight">
              {kpi.label}
            </p>
            <p className="font-display font-light text-2xl text-we-black tracking-wide leading-none">
              {kpi.value}
            </p>
            <p className={`font-sans text-xs mt-2 ${
              kpi.up === true ? "text-[#8A6820]" : kpi.up === false ? "text-[#8A3030]" : "text-we-mid-gray"
            }`}>
              {kpi.delta}
            </p>
          </div>
        ))}
      </div>

      {/* Row 1: Revenue + Orders (ComposedChart) + Channel Donut */}
      <div className="grid grid-cols-3 gap-5">
        {/* ComposedChart */}
        <div className="col-span-2 bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Receita (R$ mil) &amp; Pedidos por Mês
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={REVENUE_ORDERS} margin={{ top: 0, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip prefix="" suffix="" />} />
              <Bar yAxisId="left" dataKey="receita" name="Receita (R$ mil)" fill="#C9A84C" radius={[2, 2, 0, 0]} barSize={22} />
              <Line yAxisId="right" type="monotone" dataKey="pedidos" name="Pedidos" stroke="#111110" strokeWidth={1.5} dot={{ r: 3, fill: "#111110" }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Donut — Canal */}
        <div className="col-span-1 bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">
            Receita por Canal
          </p>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={CHANNEL_DATA} dataKey="value" innerRadius={40} outerRadius={64} paddingAngle={2} startAngle={90} endAngle={-270}>
                {CHANNEL_DATA.map((_, i) => (
                  <Cell key={i} fill={CHANNEL_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v, n) => [`${v}%`, n]}
                contentStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, border: "1px solid #E8E5E0", borderRadius: 4 }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {CHANNEL_DATA.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: CHANNEL_COLORS[i] }} />
                  <span className="font-sans text-xs text-we-gray truncate">{d.name}</span>
                </div>
                <span className="font-mono text-xs text-we-charcoal ml-2">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Monthly Trends (LineChart) + Region (BarChart grouped) */}
      <div className="grid grid-cols-2 gap-5">
        {/* LineChart — Trends */}
        <div className="bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Tendências Mensais (R$ mil)
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={MONTHLY_TRENDS} margin={{ top: 0, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip suffix=" k" />} />
              <Legend wrapperStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }} iconType="circle" iconSize={6} />
              <Line type="monotone" dataKey="receita"  name="Receita"    stroke="#111110" strokeWidth={1.5} dot={false} />
              <Line type="monotone" dataKey="producao" name="Produção"   stroke="#C9A84C" strokeWidth={1.5} dot={false} />
              <Line type="monotone" dataKey="custo"    name="CMV"        stroke="#B0ADA8" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* BarChart — Region */}
        <div className="bg-we-pure-white rounded-md px-6 pt-6 pb-4" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-5">
            Análise Regional (pedidos)
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={REGION_DATA} margin={{ top: 0, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} {...GRID_STYLE} />
              <XAxis dataKey="regiao" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8" }} iconType="circle" iconSize={6} />
              <Bar dataKey="b2b" name="B2B"  fill="#111110" radius={[2, 2, 0, 0]} barSize={14} />
              <Bar dataKey="d2c" name="D2C"  fill="#C9A84C" radius={[2, 2, 0, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Inventory Alerts + Execution Log */}
      <div className="grid grid-cols-2 gap-5">
        {/* Inventory Alert */}
        <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Alerta de Estoque</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                <th className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">SKU</th>
                <th className="px-4 py-3 text-right font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">Disponível</th>
                <th className="px-6 py-3 text-right font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {INVENTORY_ALERTS.map((item) => (
                <tr key={item.sku} style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4">
                    <p className="font-mono text-xs text-we-charcoal">{item.sku}</p>
                    <p className="font-sans text-xs text-we-gray mt-0.5">{item.name}</p>
                  </td>
                  <td className="px-4 py-4 text-right font-sans text-sm text-we-black">
                    {item.available.toLocaleString("pt-BR")}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Badge status={item.status} label={item.status === "error" ? "Crítico" : "Atenção"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Execution Log */}
        <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Log de Execução</p>
          </div>
          <div className="divide-y divide-we-light-gray">
            {EXECUTION_LOG.map((item, i) => (
              <div key={i} className="px-6 py-4 flex items-start justify-between gap-3">
                <p className="font-sans text-sm text-we-charcoal leading-snug">{item.task}</p>
                <span className={`font-sans text-2xs uppercase tracking-widest whitespace-nowrap mt-0.5 ${
                  item.priority === "done"   ? "text-[#8A6820]"
                  : item.priority === "high" ? "text-[#8A3030]"
                  : "text-we-mid-gray"
                }`}>
                  {item.due}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase text-right">
        Última sincronização: hoje, 08:00 · Water Ever Backoffice v0.2.0
      </p>
    </div>
  );
}
