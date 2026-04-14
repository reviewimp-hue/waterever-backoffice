import { useState } from "react";
import { Star, Import, Download } from "lucide-react";
import Badge from "../components/ui/Badge";

// Demo data — replaced by API when connected
export const DEMO_LEADS = [
  {
    id: "1",
    name: "Studio Move Pilates",
    category: "Pilates Studio",
    address: "R. Oscar Freire, 123 — Jardins, SP",
    phone: "(11) 99999-0001",
    rating: 4.8,
    cnpj: "12.345.678/0001-99",
    enrichment_status: "full",
  },
  {
    id: "2",
    name: "Café Origem",
    category: "Café Premium",
    address: "Av. Paulista, 900 — Bela Vista, SP",
    phone: null,
    rating: 4.5,
    cnpj: null,
    enrichment_status: "partial",
  },
  {
    id: "3",
    name: "YogaLab SP",
    category: "Yoga Studio",
    address: "R. Haddock Lobo, 55 — Cerqueira César, SP",
    phone: "(11) 99999-0003",
    rating: 4.2,
    cnpj: "98.765.432/0001-11",
    enrichment_status: "full",
  },
  {
    id: "4",
    name: "Wellness Club Itaim",
    category: "Wellness Space",
    address: "Av. Brigadeiro Faria Lima, 2232 — Itaim, SP",
    phone: "(11) 98765-4321",
    rating: 4.6,
    cnpj: null,
    enrichment_status: "none",
  },
  {
    id: "5",
    name: "Empório Natural",
    category: "Natural Store",
    address: "R. Augusta, 450 — Consolação, SP",
    phone: "(11) 91234-5678",
    rating: 4.4,
    cnpj: "45.678.901/0001-22",
    enrichment_status: "partial",
  },
  {
    id: "6",
    name: "Forma Pilates Studio",
    category: "Pilates Studio",
    address: "R. Teodoro Sampaio, 850 — Pinheiros, SP",
    phone: "(11) 97654-3210",
    rating: 4.9,
    cnpj: "77.654.321/0001-33",
    enrichment_status: "full",
  },
];

const ENRICHMENT_LABEL = { full: "Enriquecido", partial: "Parcial", none: "Não encontrado" };

function StarRating({ value }) {
  const full = Math.floor(value);
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={12}
          className={i <= full ? "text-we-gold" : "text-we-light-gray"}
          fill={i <= full ? "#C9A84C" : "none"}
        />
      ))}
      <span className="font-mono text-xs text-we-charcoal ml-1">{value.toFixed(1)}</span>
    </span>
  );
}

/**
 * LeadResults — embeddable table.
 * Props: leads (array), onImport (fn called with selected IDs)
 */
export default function LeadResults({ leads = DEMO_LEADS, onImport }) {
  const [checked, setChecked] = useState(new Set());

  const toggleAll = (e) => {
    setChecked(e.target.checked ? new Set(leads.map((l) => l.id)) : new Set());
  };

  const toggleOne = (id) => {
    const next = new Set(checked);
    next.has(id) ? next.delete(id) : next.add(id);
    setChecked(next);
  };

  const handleImport = () => {
    const selected = leads.filter((l) => checked.has(l.id));
    onImport?.(selected);
  };

  return (
    <div className="space-y-4">
      {/* Results header */}
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{leads.length}</span> leads encontrados
          {checked.size > 0 && (
            <span className="ml-2 text-we-mid-gray">· {checked.size} selecionados</span>
          )}
        </p>

        <div className="flex gap-2">
          <button
            className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors"
            style={{ border: "1px solid #D0C5B2" }}
          >
            <Download size={13} /> CSV
          </button>

          {checked.size > 0 && (
            <button
              onClick={handleImport}
              className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase bg-we-gold text-we-black px-4 h-8 rounded transition-colors hover:bg-we-charcoal hover:text-we-soft-white"
            >
              <Import size={13} />
              Importar {checked.size} para CRM
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        <table className="w-full">
          <thead>
            <tr className="bg-we-soft-white">
              <th className="px-4 py-3 w-8">
                <input
                  type="checkbox"
                  className="accent-we-gold"
                  onChange={toggleAll}
                  checked={checked.size === leads.length && leads.length > 0}
                />
              </th>
              {["Empresa", "Categoria", "Endereço", "Telefone", "Rating", "CNPJ", ""].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr
                key={lead.id}
                onClick={() => toggleOne(lead.id)}
                className="cursor-pointer transition-colors"
                style={{
                  borderTop: "1px solid #E8E5E0",
                  background: checked.has(lead.id) ? "#F5EDD6" : undefined,
                }}
                onMouseEnter={(e) => {
                  if (!checked.has(lead.id)) e.currentTarget.style.background = "#F8F6F3";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = checked.has(lead.id) ? "#F5EDD6" : "";
                }}
              >
                <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    className="accent-we-gold"
                    checked={checked.has(lead.id)}
                    onChange={() => toggleOne(lead.id)}
                  />
                </td>
                <td className="px-4 py-4 font-sans text-sm font-medium text-we-black whitespace-nowrap">
                  {lead.name}
                </td>
                <td className="px-4 py-4 font-sans text-xs text-we-mid-gray whitespace-nowrap">
                  {lead.category}
                </td>
                <td className="px-4 py-4 font-sans text-xs text-we-gray max-w-48 truncate">
                  {lead.address}
                </td>
                <td className="px-4 py-4 font-mono text-xs text-we-gray whitespace-nowrap">
                  {lead.phone ?? <span className="text-we-mid-gray">—</span>}
                </td>
                <td className="px-4 py-4">
                  <StarRating value={lead.rating} />
                </td>
                <td className="px-4 py-4">
                  <Badge
                    status={lead.enrichment_status}
                    label={ENRICHMENT_LABEL[lead.enrichment_status]}
                  />
                </td>
                <td className="px-4 py-4 text-right">
                  <button
                    onClick={(e) => { e.stopPropagation(); onImport?.([lead]); }}
                    className="font-sans text-2xs uppercase tracking-widest text-we-gold hover:text-we-charcoal transition-colors whitespace-nowrap"
                  >
                    Importar →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
