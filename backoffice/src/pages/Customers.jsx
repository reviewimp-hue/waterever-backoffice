import { useState } from "react";
import { Plus, Search, Download, ChevronRight } from "lucide-react";
import Badge from "../components/ui/Badge";

const B2B_METRICS = [
  { label: "Parcerias Ativas",    value: "128",    sub: "+4.2% trimestral" },
  { label: "Volume Negociado",    value: "42.5k L", sub: "Média mensal" },
  { label: "Taxa de Retenção",    value: "98.2%",  sub: "Benchmark B2B" },
  { label: "Aquisições Pendentes", value: "12",    sub: "Revisar leads", action: true },
];

const B2B_ROWS = [
  { name: "Estúdio Pilates Forma", category: "Pilates Studio",   city: "São Paulo, SP", mtd: "R$ 4.200",  status: "active",   source: "Indicação" },
  { name: "Café Ritual",           category: "Specialty Coffee", city: "São Paulo, SP", mtd: "R$ 2.800",  status: "active",   source: "Direct" },
  { name: "Yoga Space BH",         category: "Yoga Studio",      city: "Belo Horizonte, MG", mtd: "R$ 1.950", status: "contacted", source: "Orgânico" },
  { name: "Wellness Club SP",      category: "Wellness Spa",     city: "São Paulo, SP", mtd: "R$ 6.500",  status: "qualified", source: "Parceiro" },
  { name: "Academia Premium Fit",  category: "Premium Gym",      city: "Rio de Janeiro, RJ", mtd: "R$ 3.100", status: "active",  source: "WhatsApp" },
  { name: "Empório Natural",       category: "Natural Store",    city: "Florianópolis, SC", mtd: "R$ 1.400", status: "new",    source: "Instagram" },
];

const D2C_ROWS = [
  { name: "Ana Beatriz C.", city: "São Paulo, SP", ltv: "R$ 2.400",  status: "active",   plan: "Reserve Mensal" },
  { name: "Rafael M.",      city: "Rio de Janeiro, RJ", ltv: "R$ 1.850", status: "active",  plan: "Semanal Premium" },
  { name: "Clara V.",       city: "Florianópolis, SC", ltv: "R$ 4.900", status: "qualified", plan: "Estate Diamond" },
  { name: "Bruno S.",       city: "Curitiba, PR",  ltv: "R$ 980",   status: "contacted", plan: "Unitário" },
  { name: "Marina F.",      city: "Brasília, DF",  ltv: "R$ 3.200", status: "active",   plan: "Reserve Mensal" },
];

const STATUS_LABEL = {
  active: "Ativo", contacted: "Contactado", qualified: "Qualificado",
  new: "Novo", closed: "Fechado",
};

export default function Customers() {
  const [tab, setTab] = useState("b2b");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">Customers</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">
            Carteira de clientes B2B e D2C
          </p>
        </div>
        <button className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase bg-we-black text-we-soft-white px-5 py-2.5 rounded">
          <Plus size={13} /> Novo Cliente
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {[{ id: "b2b", label: "B2B" }, { id: "d2c", label: "D2C" }].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              tab === t.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* B2B View */}
      {tab === "b2b" && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-4 gap-4">
            {B2B_METRICS.map((m) => (
              <div key={m.label} className="bg-we-pure-white rounded-md px-5 py-5" style={{ border: "1px solid #E8E5E0" }}>
                <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">{m.label}</p>
                <p className="font-display font-light text-3xl text-we-black">{m.value}</p>
                <p className={`font-sans text-xs mt-2 ${m.action ? "text-we-gold cursor-pointer underline" : "text-we-mid-gray"}`}>
                  {m.sub}
                </p>
              </div>
            ))}
          </div>

          {/* B2B Table */}
          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Registro B2B</p>
              <div className="flex gap-2 items-center">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-2 text-we-mid-gray" />
                  <input
                    placeholder="Buscar empresa..."
                    className="text-sm font-sans text-we-charcoal placeholder-we-mid-gray pl-8 pr-3 h-8 rounded bg-we-soft-white"
                    style={{ border: "1px solid #E8E5E0" }}
                  />
                </div>
                <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                  <Download size={13} />
                </button>
              </div>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["Empresa", "Categoria", "Cidade", "Compras (mês)", "Status", "Origem", ""].map((h) => (
                    <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {B2B_ROWS.map((row, i) => (
                  <tr
                    key={i}
                    className="hover:bg-we-soft-white cursor-pointer transition-colors"
                    style={{ borderTop: "1px solid #E8E5E0" }}
                  >
                    <td className="px-6 py-4 font-sans text-sm text-we-black font-medium">{row.name}</td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{row.category}</td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{row.city}</td>
                    <td className="px-6 py-4 font-mono text-sm text-we-black">{row.mtd}</td>
                    <td className="px-6 py-4">
                      <Badge status={row.status} label={STATUS_LABEL[row.status]} />
                    </td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{row.source}</td>
                    <td className="px-4 py-4 text-we-mid-gray"><ChevronRight size={14} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Philosophy quote */}
          <blockquote className="px-6 py-5 bg-we-warm-white rounded-md">
            <p className="font-display font-light text-lg text-we-charcoal italic tracking-wide">
              "A hidratação é o fundamento do bem-estar. Curar sua distribuição é cuidar da experiência."
            </p>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mt-3">
              Water Ever — Filosofia de parceria B2B
            </p>
          </blockquote>
        </div>
      )}

      {/* D2C View */}
      {tab === "d2c" && (
        <div className="space-y-6">
          <p className="font-sans text-sm text-we-gray">
            Clientes diretos — canal D2C. Segmento privado com foco em retenção e LTV.
          </p>

          <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">Reserve — D2C</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-we-soft-white">
                  {["Nome", "Cidade", "LTV", "Status", "Plano"].map((h) => (
                    <th key={h} className="px-6 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {D2C_ROWS.map((row, i) => (
                  <tr
                    key={i}
                    className="hover:bg-we-soft-white cursor-pointer transition-colors"
                    style={{ borderTop: "1px solid #E8E5E0" }}
                  >
                    <td className="px-6 py-4 font-sans text-sm text-we-black font-medium">{row.name}</td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{row.city}</td>
                    <td className="px-6 py-4 font-mono text-sm text-we-black">{row.ltv}</td>
                    <td className="px-6 py-4">
                      <Badge status={row.status} label={STATUS_LABEL[row.status]} />
                    </td>
                    <td className="px-6 py-4 font-sans text-sm text-we-gray">{row.plan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
