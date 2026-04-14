import { Plus, Download, Filter } from "lucide-react";
import Badge from "../components/ui/Badge";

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

const PRODUCTION = [
  { batch: "WE-001-092", sku: "WE-001", desc: "Noir Citrus", qty: "12.000 un", date: "12 Mai", status: "active" },
  { batch: "WE-002-091", sku: "WE-002", desc: "Pure Mineral", qty: "8.000 un", date: "28 Abr", status: "warning" },
  { batch: "WE-003-090", sku: "WE-003", desc: "Soft Bergamot", qty: "10.000 un", date: "30 Mar", status: "inactive" },
];

const STATUS_LABEL = { active: "OK", warning: "Atenção", error: "Crítico", inactive: "Concluído" };

export default function SupplyChain() {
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
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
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
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.pct}%`,
                            background: item.pct < 10 ? "#8A3030" : item.pct < 50 ? "#8A6820" : "#3A3838",
                          }}
                        />
                      </div>
                      <span className="font-mono text-xs text-we-gray">{item.pct}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge status={item.status} label={STATUS_LABEL[item.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Production Schedule */}
      <section>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">Calendário de Produção</p>
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Lote", "SKU", "Produto", "Quantidade", "Data Produção", "Status"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PRODUCTION.map((p, i) => (
                <tr key={i} className="hover:bg-we-soft-white transition-colors" style={{ borderTop: "1px solid #E8E5E0" }}>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{p.batch}</td>
                  <td className="px-6 py-4 font-mono text-xs text-we-charcoal">{p.sku}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-black">{p.desc}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-gray">{p.qty}</td>
                  <td className="px-6 py-4 font-sans text-sm text-we-charcoal">{p.date}</td>
                  <td className="px-6 py-4">
                    <Badge status={p.status} label={STATUS_LABEL[p.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="font-sans text-2xs text-we-mid-gray tracking-widest uppercase text-right">
        Water Ever Supply Chain · v4.2.0
      </p>
    </div>
  );
}
