import { useState } from "react";
import { Star, ArrowDownToLine, Download } from "lucide-react";

// ─── Enrichment badge ─────────────────────────────────────────────────────────

const ENRICHMENT = {
  full:    { label: "Enriquecido",   bg: "#F5EDD6", color: "#8A6820" },
  partial: { label: "Parcial",       bg: "#F5F0E8", color: "#6B6868" },
  none:    { label: "Não encontrado",bg: "#F0EDE8", color: "#B0ADA8" },
};

function EnrichmentBadge({ status }) {
  const cfg = ENRICHMENT[status] ?? ENRICHMENT.none;
  return (
    <span
      style={{
        display: "inline-block",
        background: cfg.bg,
        color: cfg.color,
        fontFamily: "DM Sans, sans-serif",
        fontSize: 11,
        fontWeight: 500,
        letterSpacing: "0.04em",
        padding: "3px 9px",
        borderRadius: 999,
      }}
    >
      {cfg.label}
    </span>
  );
}

// ─── Star rating ──────────────────────────────────────────────────────────────

function StarRating({ value }) {
  const num = parseFloat(value) || 0;
  const full = Math.floor(num);
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={12}
          fill={i <= full ? "#C9A84C" : "none"}
          style={{ color: i <= full ? "#C9A84C" : "#D0C5B2" }}
        />
      ))}
      <span className="font-mono text-xs text-we-charcoal ml-1">{num.toFixed(1)}</span>
    </span>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div
      className="bg-we-pure-white rounded-md flex flex-col items-center justify-center py-16"
      style={{ border: "1px solid #E8E5E0" }}
    >
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 14, color: "#B0ADA8" }}>
        Nenhum lead encontrado com os parâmetros informados.
      </p>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#D0C5B2", marginTop: 4 }}>
        Tente ampliar o raio, reduzir o rating mínimo ou adicionar mais categorias.
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * LeadResults — displays real API leads in a selectable table.
 * Props:
 *   leads    — array of lead objects from /api/leads/generate
 *   onImport — optional callback called with selected lead objects after import
 */
export default function LeadResults({ leads = [], onImport }) {
  const [checked, setChecked]     = useState(new Set());
  const [importing, setImporting] = useState(false);

  const toggleAll = (e) =>
    setChecked(e.target.checked ? new Set(leads.map((l) => l.place_id)) : new Set());

  const toggleOne = (pid) => {
    const next = new Set(checked);
    next.has(pid) ? next.delete(pid) : next.add(pid);
    setChecked(next);
  };

  const handleImport = async (placeIds) => {
    setImporting(true);
    try {
      const resp = await fetch("http://localhost:5002/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_ids: placeIds }),
      });
      const data = await resp.json();
      if (data.status === "ok") {
        onImport?.(leads.filter((l) => placeIds.includes(l.place_id)));
        setChecked(new Set());
      }
    } catch {
      // silently ignore — user sees no state change, can retry
    } finally {
      setImporting(false);
    }
  };

  const handleExportCSV = async () => {
    const resp = await fetch("http://localhost:5002/api/leads/export");
    const blob = await resp.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = "leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (leads.length === 0) return <EmptyState />;

  const selectedIds = [...checked];
  const allChecked  = checked.size === leads.length && leads.length > 0;

  return (
    <div className="space-y-4">
      {/* ── Header bar ── */}
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{leads.length}</span> leads encontrados
          {checked.size > 0 && (
            <span className="ml-2 text-we-mid-gray">· {checked.size} selecionados</span>
          )}
        </p>

        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors"
            style={{ border: "1px solid #D0C5B2" }}
          >
            <Download size={13} /> CSV
          </button>

          {checked.size > 0 && (
            <button
              onClick={() => handleImport(selectedIds)}
              disabled={importing}
              className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase px-4 h-8 rounded transition-colors"
              style={{
                background: importing ? "#D0C5B2" : "#111110",
                color: "#FFFFFF",
                border: "none",
                cursor: importing ? "not-allowed" : "pointer",
              }}
            >
              <ArrowDownToLine size={13} />
              {importing ? "Importando…" : `Importar ${checked.size} para CRM`}
            </button>
          )}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-we-pure-white rounded-md overflow-x-auto" style={{ border: "1px solid #E8E5E0" }}>
        <table className="w-full">
          <thead>
            <tr className="bg-we-soft-white">
              <th className="px-4 py-3 w-8">
                <input
                  type="checkbox"
                  className="accent-we-gold"
                  onChange={toggleAll}
                  checked={allChecked}
                />
              </th>
              {["Empresa", "Categoria", "Cidade / Estado", "Telefone", "Rating", "Enriquecimento", ""].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const pid      = lead.place_id;
              const isChecked = checked.has(pid);
              return (
                <tr
                  key={pid || lead.id}
                  onClick={() => toggleOne(pid)}
                  className="cursor-pointer transition-colors"
                  style={{
                    borderTop: "1px solid #E8E5E0",
                    background: isChecked ? "#F5EDD6" : undefined,
                  }}
                  onMouseEnter={(e) => {
                    if (!isChecked) e.currentTarget.style.background = "#F8F6F3";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isChecked ? "#F5EDD6" : "";
                  }}
                >
                  {/* Checkbox */}
                  <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="accent-we-gold"
                      checked={isChecked}
                      onChange={() => toggleOne(pid)}
                    />
                  </td>

                  {/* Name */}
                  <td className="px-4 py-4 font-sans text-sm font-medium text-we-black whitespace-nowrap">
                    {lead.name}
                  </td>

                  {/* Category */}
                  <td className="px-4 py-4 font-sans text-xs text-we-mid-gray whitespace-nowrap">
                    {lead.category || "—"}
                  </td>

                  {/* City / State */}
                  <td className="px-4 py-4 font-sans text-xs text-we-gray whitespace-nowrap">
                    {[lead.city, lead.state].filter(Boolean).join(", ") || lead.address || "—"}
                  </td>

                  {/* Phone */}
                  <td className="px-4 py-4 font-mono text-xs text-we-gray whitespace-nowrap">
                    {lead.phone
                      ? lead.phone
                      : <span className="text-we-mid-gray">—</span>
                    }
                  </td>

                  {/* Rating */}
                  <td className="px-4 py-4">
                    {lead.google_rating
                      ? <StarRating value={lead.google_rating} />
                      : <span className="text-we-mid-gray text-xs">—</span>
                    }
                  </td>

                  {/* Enrichment badge */}
                  <td className="px-4 py-4">
                    <EnrichmentBadge status={lead.enrichment_status} />
                  </td>

                  {/* Row action */}
                  <td className="px-4 py-4 text-right">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleImport([pid]); }}
                      disabled={importing}
                      className="font-sans text-2xs uppercase tracking-widest text-we-gold hover:text-we-charcoal transition-colors whitespace-nowrap"
                      style={{ background: "none", border: "none", cursor: "pointer" }}
                    >
                      Importar →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
