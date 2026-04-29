import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Star, ArrowDownToLine, Download, X, ExternalLink } from "lucide-react";
import { useRefresh } from "../context/RefreshContext";
import { phoneToWhatsApp } from "../utils/format";

const WA_ICON = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function stripDomain(url) {
  if (!url) return null;
  try {
    const { hostname } = new URL(url.startsWith("http") ? url : `https://${url}`);
    return hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/, "");
  }
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ message, type = "ok", onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      style={{
        position: "fixed",
        bottom: 28,
        right: 28,
        zIndex: 1000,
        background: type === "error" ? "#3A0F0F" : "#111110",
        color: "#FFFFFF",
        fontFamily: "DM Sans, sans-serif",
        fontSize: 13,
        padding: "12px 20px",
        borderRadius: 8,
        boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
        display: "flex",
        alignItems: "center",
        gap: 12,
        maxWidth: 360,
      }}
    >
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={onClose}
        style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.5)", lineHeight: 0, padding: 0 }}
      >
        <X size={13} />
      </button>
    </div>
  );
}

// ─── Enrichment badge ─────────────────────────────────────────────────────────

function EnrichmentBadge({ status }) {
  const { t } = useTranslation();
  const CONFIG = {
    full:    { key: "sales.enrichment_full",      bg: "#F5EDD6", color: "#8A6820" },
    partial: { key: "sales.enrichment_partial",   bg: "#F5F0E8", color: "#6B6868" },
    none:    { key: "sales.enrichment_not_found", bg: "#F0EDE8", color: "#B0ADA8" },
  };
  const cfg = CONFIG[status] ?? CONFIG.none;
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
        whiteSpace: "nowrap",
      }}
    >
      {t(cfg.key)}
    </span>
  );
}

// ─── Slide-over detail panel ──────────────────────────────────────────────────

function LeadSlideOver({ lead, onClose }) {
  if (!lead) return null;

  const ratingNum = parseFloat(lead.rating || lead.google_rating) || 0;
  const ratingLabel = ratingNum
    ? `${ratingNum.toFixed(1)} ★${lead.rating_count > 0 ? ` (${lead.rating_count})` : ""}`
    : "—";

  const rows = [
    ["Category",          lead.category],
    ["Neighborhood",      lead.neighborhood],
    ["Address",           lead.address],
    ["City / State",      [lead.city, lead.state].filter(Boolean).join(", ")],
    ["Phone",             lead.phone || "—"],
    ["Website",           lead.website ? { href: lead.website, label: stripDomain(lead.website) } : null],
    ["Email",             lead.email || lead.company_email || "—"],
    ["Rating",            ratingLabel],
    ["CNPJ",              lead.cnpj || "—"],
    ["Company",           lead.company_name || "—"],
    ["Company size",      lead.company_size || "—"],
    ["Source",            lead.source || "—"],
    ["Created at",        lead.created_at ? lead.created_at.slice(0, 10) : "—"],
  ];

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.25)", zIndex: 200 }} />
      <div
        style={{
          position: "fixed", top: 0, right: 0, bottom: 0, width: 400,
          background: "#FFFFFF", zIndex: 201,
          boxShadow: "-4px 0 24px rgba(0,0,0,0.10)",
          display: "flex", flexDirection: "column",
          fontFamily: "DM Sans, sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #E8E5E0", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#111110", margin: "0 0 6px" }}>{lead.name}</p>
            <EnrichmentBadge status={lead.enrichment_status} />
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#B0ADA8", lineHeight: 0, padding: 4, flexShrink: 0 }}>
            <X size={16} />
          </button>
        </div>

        {/* Fields */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {rows.map(([label, val]) => (
                <tr key={label} style={{ borderBottom: "1px solid #F0EDE8" }}>
                  <td style={{ padding: "9px 0", fontSize: 11, fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "#B0ADA8", width: "42%", verticalAlign: "top" }}>
                    {label}
                  </td>
                  <td style={{ padding: "9px 0 9px 12px", fontSize: 13, color: "#3A3838", wordBreak: "break-word" }}>
                    {val && typeof val === "object" && val.href ? (
                      <a
                        href={val.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#C9A84C", display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none" }}
                      >
                        {val.label}
                        <ExternalLink size={11} />
                      </a>
                    ) : (
                      val || "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  const { t } = useTranslation();
  return (
    <div
      className="bg-we-pure-white rounded-md flex flex-col items-center justify-center py-16"
      style={{ border: "1px solid #E8E5E0" }}
    >
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 14, color: "#B0ADA8" }}>
        {t("sales.no_results")}
      </p>
      <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 12, color: "#D0C5B2", marginTop: 4 }}>
        {t("sales.no_results_hint")}
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * LeadResults — displays real API leads in a selectable table.
 * Props:
 *   leads      — array of lead objects from /api/leads/generate
 *   onImport   — optional callback called with selected lead objects after import
 *   categories — array of category strings (for results sub-text)
 *   states     — array of state strings (for results sub-text)
 */
export default function LeadResults({ leads = [], onImport, categories = [], states = [] }) {
  const { t } = useTranslation();
  const { refreshCustomers } = useRefresh();
  const [checked, setChecked]     = useState(new Set());
  const [importing, setImporting] = useState(false);
  const [toast, setToast]         = useState(null);
  const [slideOver, setSlideOver] = useState(null);

  const showToast = (message, type = "ok") => setToast({ message, type });

  const toggleAll = (e) =>
    setChecked(e.target.checked ? new Set(leads.map((l) => l.place_id)) : new Set());

  const toggleOne = (pid) => {
    const next = new Set(checked);
    next.has(pid) ? next.delete(pid) : next.add(pid);
    setChecked(next);
  };

  const handleImport = async (placeIds) => {
    console.log("[LeadResults] Importing place_ids:", placeIds);
    setImporting(true);
    try {
      const resp = await fetch("http://localhost:5002/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_ids: placeIds }),
      });
      const data = await resp.json();
      console.log("[LeadResults] Import response:", data);
      if (data.status === "ok") {
        showToast(t("sales.leads_imported", { count: data.imported ?? placeIds.length }));
        refreshCustomers();
        onImport?.(leads.filter((l) => placeIds.includes(l.place_id)));
        setTimeout(() => window.open('/customers', '_blank'), 1500);
        setChecked(new Set());
      } else {
        showToast(data.reason || data.message || t("sales.api_connection_error"), "error");
      }
    } catch (err) {
      console.error("[LeadResults] Import fetch error:", err);
      showToast(t("sales.api_connection_error"), "error");
    } finally {
      setImporting(false);
    }
  };

  const handleExportCSV = () => {
    const date = new Date().toISOString().slice(0, 10);
    const headers = ["name", "category", "neighborhood", "address", "city", "state", "phone", "website", "rating", "rating_count", "enrichment_status", "cnpj", "source", "created_at"];
    const rows = [
      headers.join(","),
      ...leads.map((l) =>
        headers.map((k) => `"${String(l[k] ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `waterever-leads-${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (leads.length === 0) return <EmptyState />;

  const selectedIds   = [...checked];
  const allChecked    = checked.size === leads.length && leads.length > 0;
  const locationLabel = states.length > 0 ? states.join(", ") : "Brazil";
  const categoryLabel = categories.length > 0 ? categories.join(", ") : "";

  // Column header definitions
  const COLS = [
    t("sales.col_name",         "Business Name"),
    t("sales.col_category",     "Category"),
    t("sales.col_neighborhood", "Neighborhood"),
    t("sales.col_address",      "Address"),
    t("sales.col_phone",        "Phone"),
    t("sales.col_website",      "Website"),
    t("sales.col_email",        "Email"),
    t("sales.col_rating",       "Rating"),
    t("sales.col_reviews",      "Reviews"),
    t("sales.col_enrichment",   "Enrichment"),
    "",
  ];

  const tdBase = { padding: "0 16px", height: 52, verticalAlign: "middle", borderTop: "1px solid #E8E5E0", fontFamily: "DM Sans, sans-serif" };
  const stickyStyle = (left) => ({ ...tdBase, position: "sticky", left, background: "inherit", zIndex: 1 });

  return (
    <div className="space-y-4">
      {/* ── Header bar ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#6B6868", margin: 0 }}>
            <span style={{ fontWeight: 600, color: "#111110" }}>{leads.length}</span>
            {" "}{t("sales.leads_found", { count: leads.length })}
            {checked.size > 0 && (
              <span style={{ color: "#B0ADA8", marginLeft: 8 }}>· {checked.size} {t("sales.import_selected", "selected")}</span>
            )}
          </p>
          {(categoryLabel || locationLabel) && (
            <p style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8", margin: "2px 0 0" }}>
              {categoryLabel && <>{categoryLabel} · </>}
              {locationLabel}
            </p>
          )}
        </div>

        <div className="flex gap-2 flex-shrink-0">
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
              {importing
                ? t("sales.searching", "Importing…")
                : t("sales.import_selected", "Import Selected")}
            </button>
          )}
        </div>
      </div>

      {/* ── Table ── */}
      <div
        className="bg-we-pure-white rounded-md"
        style={{ border: "1px solid #E8E5E0", overflowX: "auto" }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1100 }}>
          <thead>
            <tr style={{ background: "#F8F6F3" }}>
              {/* Sticky checkbox header */}
              <th
                style={{
                  position: "sticky", left: 0, zIndex: 2,
                  background: "#F8F6F3", width: 40, padding: "0 12px",
                  borderBottom: "1px solid #E8E5E0",
                }}
              >
                <input type="checkbox" className="accent-we-gold" onChange={toggleAll} checked={allChecked} />
              </th>
              {COLS.map((h, i) => (
                <th
                  key={i}
                  style={{
                    padding: "12px 16px",
                    textAlign: "left",
                    fontFamily: "DM Sans, sans-serif",
                    fontSize: 10,
                    fontWeight: 500,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "#B0ADA8",
                    whiteSpace: "nowrap",
                    borderBottom: "1px solid #E8E5E0",
                    // Sticky name column header
                    ...(i === 0 ? { position: "sticky", left: 40, zIndex: 2, background: "#F8F6F3" } : {}),
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const pid       = lead.place_id;
              const isChecked = checked.has(pid);
              const rowBg     = isChecked ? "#F5EDD6" : "#FFFFFF";

              const missingPhone = lead.contact_missing === "true" || lead.contact_missing === true || !lead.phone;
              const waLink = phoneToWhatsApp(lead.phone);
              const domain       = stripDomain(lead.website);
              const ratingNum    = parseFloat(lead.rating) || 0;
              const reviewCount  = parseInt(lead.rating_count, 10) || 0;

              return (
                <tr
                  key={pid || lead.id}
                  onClick={() => toggleOne(pid)}
                  style={{ background: rowBg, cursor: "pointer" }}
                  onMouseEnter={(e) => { if (!isChecked) e.currentTarget.style.background = "#F8F6F3"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = rowBg; }}
                >
                  {/* Sticky checkbox */}
                  <td
                    style={{ ...stickyStyle(0), width: 40, background: rowBg }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input type="checkbox" className="accent-we-gold" checked={isChecked} onChange={() => toggleOne(pid)} />
                  </td>

                  {/* Sticky name */}
                  <td style={{ ...stickyStyle(40), minWidth: 180, maxWidth: 200, background: rowBg }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#111110", whiteSpace: "nowrap" }}>
                      {lead.name}
                    </span>
                  </td>

                  {/* Category */}
                  <td style={{ ...tdBase, minWidth: 110 }}>
                    <span style={{
                      display: "inline-block",
                      background: "#F0EDE8",
                      color: "#6B6868",
                      fontSize: 10,
                      fontWeight: 500,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      padding: "3px 8px",
                      borderRadius: 4,
                      whiteSpace: "nowrap",
                    }}>
                      {lead.category || "—"}
                    </span>
                  </td>

                  {/* Neighborhood */}
                  <td style={{ ...tdBase, minWidth: 130, fontSize: 13, color: "#6B6868" }}>
                    {lead.neighborhood || "—"}
                  </td>

                  {/* Address — truncated with title tooltip */}
                  <td style={{ ...tdBase, minWidth: 180, maxWidth: 220 }}>
                    <span
                      title={lead.address}
                      style={{
                        display: "block",
                        fontSize: 12,
                        color: "#6B6868",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        maxWidth: 220,
                      }}
                    >
                      {lead.address || "—"}
                    </span>
                  </td>

                  {/* Phone */}
                  <td style={{ ...tdBase, minWidth: 130 }} onClick={(e) => e.stopPropagation()}>
                    {missingPhone ? (
                      <span style={{ color: "#B0ADA8", fontSize: 13 }}>—</span>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ color: "#C9A84C", fontSize: 13, fontFamily: "DM Mono, monospace" }}>{lead.phone}</span>
                        {waLink && (
                          <a href={waLink} target="_blank" rel="noopener noreferrer" title="Open WhatsApp"
                            style={{ display: "inline-flex", alignItems: "center", color: "#25D366", flexShrink: 0 }}>
                            {WA_ICON}
                          </a>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Website */}
                  <td style={{ ...tdBase, minWidth: 130 }} onClick={(e) => e.stopPropagation()}>
                    {domain ? (
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#C9A84C", fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3 }}
                      >
                        <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{domain}</span>
                        <ExternalLink size={10} style={{ flexShrink: 0 }} />
                      </a>
                    ) : (
                      <span style={{ color: "#B0ADA8", fontSize: 13 }}>—</span>
                    )}
                  </td>

                  {/* Email */}
                  <td style={{ ...tdBase, minWidth: 160 }} onClick={(e) => e.stopPropagation()}>
                    {lead.company_email ? (
                      <a
                        href={`mailto:${lead.company_email}`}
                        title={lead.company_email}
                        style={{
                          color: "#C9A84C",
                          fontSize: 12,
                          textDecoration: "none",
                          display: "block",
                          maxWidth: 155,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {lead.company_email}
                      </a>
                    ) : (
                      <span style={{ color: "#B0ADA8", fontSize: 13 }}>—</span>
                    )}
                  </td>

                  {/* Rating */}
                  <td style={{ ...tdBase, minWidth: 70 }}>
                    {ratingNum ? (
                      <span style={{ fontSize: 13, color: "#3A3838", display: "inline-flex", alignItems: "center", gap: 3 }}>
                        {ratingNum.toFixed(1)}
                        <Star size={11} fill="#C9A84C" style={{ color: "#C9A84C" }} />
                      </span>
                    ) : (
                      <span style={{ color: "#B0ADA8", fontSize: 13 }}>—</span>
                    )}
                  </td>

                  {/* Reviews count */}
                  <td style={{ ...tdBase, minWidth: 65, fontSize: 12, color: "#B0ADA8" }}>
                    {reviewCount > 0 ? `(${reviewCount})` : "—"}
                  </td>

                  {/* Enrichment badge */}
                  <td style={{ ...tdBase, minWidth: 100 }}>
                    <EnrichmentBadge status={lead.enrichment_status} />
                  </td>

                  {/* Actions */}
                  <td style={{ ...tdBase, minWidth: 100, textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleImport([pid])}
                      disabled={importing}
                      className="font-sans text-2xs uppercase tracking-widest text-we-gold hover:text-we-charcoal transition-colors"
                      style={{ background: "none", border: "none", cursor: "pointer" }}
                    >
                      {t("sales.import_single")}
                    </button>
                    <span style={{ color: "#D0C5B2", margin: "0 5px" }}>·</span>
                    <button
                      onClick={() => setSlideOver(lead)}
                      className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray hover:text-we-charcoal transition-colors"
                      style={{ background: "none", border: "none", cursor: "pointer" }}
                    >
                      {t("sales.view_details")}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {slideOver && <LeadSlideOver lead={slideOver} onClose={() => setSlideOver(null)} />}
      {toast     && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
