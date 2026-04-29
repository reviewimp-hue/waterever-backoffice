import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search, Download, ExternalLink, Star } from "lucide-react";
import CustomerProfile from "../components/CustomerProfile";
import { phoneToWhatsApp } from "../utils/format";

const WA_ICON = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const D2C_ROWS = [
  { place_id: "d2c_1", name: "Ana Beatriz C.", city: "São Paulo", state: "SP", phone: "+55 11 99000-1111", plan: "Reserve Mensal", newsletter: true, source: "instagram", ltv: "R$ 2.400", status: "active" },
  { place_id: "d2c_2", name: "Rafael M.", city: "Rio de Janeiro", state: "RJ", phone: "+55 21 98000-2222", plan: "Semanal Premium", newsletter: false, source: "referral", ltv: "R$ 1.850", status: "active" },
  { place_id: "d2c_3", name: "Clara V.", city: "Florianópolis", state: "SC", phone: "+55 48 97000-3333", plan: "Estate Diamond", newsletter: true, source: "google", ltv: "R$ 4.900", status: "qualified" },
  { place_id: "d2c_4", name: "Bruno S.", city: "Curitiba", state: "PR", phone: "", plan: "Unitário", newsletter: false, source: "instagram", ltv: "R$ 980", status: "contacted" },
  { place_id: "d2c_5", name: "Marina F.", city: "Brasília", state: "DF", phone: "+55 61 96000-5555", plan: "Reserve Mensal", newsletter: true, source: "organic", ltv: "R$ 3.200", status: "active" },
];

const STATUS_COLORS = {
  new:       { bg: "#F0EDE8", color: "#9E9B96" },
  contacted: { bg: "#EAF0FB", color: "#3B6CC9" },
  replied:   { bg: "#EDF6EF", color: "#3B8C50" },
  qualified: { bg: "#F5EDD6", color: "#8A6820" },
  closed:    { bg: "#F0EDE8", color: "#9E9B96" },
  active:    { bg: "#EDF6EF", color: "#3B8C50" },
};

function StatusPill({ status, label }) {
  const s = STATUS_COLORS[status] || STATUS_COLORS.new;
  return (
    <span style={{ background: s.bg, color: s.color, fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, padding: "3px 9px", borderRadius: 999, whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

function EnrichmentPill({ status, t }) {
  if (status === "full") return <span style={{ background: "#F5EDD6", color: "#8A6820", fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, padding: "3px 9px", borderRadius: 999 }}>{t("sales.enrichment_full")}</span>;
  if (status === "partial") return <span style={{ background: "#F5F0E8", color: "#6B6868", fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, padding: "3px 9px", borderRadius: 999 }}>{t("sales.enrichment_partial")}</span>;
  return <span style={{ background: "#F0EDE8", color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, padding: "3px 9px", borderRadius: 999 }}>—</span>;
}

const tdBase = { padding: "0 14px", height: 52, verticalAlign: "middle", borderTop: "1px solid #E8E5E0", whiteSpace: "nowrap" };
const thBase = { padding: "10px 14px", textAlign: "left", fontFamily: "DM Sans", fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9E9B96", whiteSpace: "nowrap", background: "#F8F6F3", borderBottom: "1px solid #E8E5E0" };
const stickyTd = (left, bg = "#FFF") => ({ ...tdBase, position: "sticky", left, background: bg, zIndex: 1 });
const stickyTh = (left) => ({ ...thBase, position: "sticky", left, background: "#F8F6F3", zIndex: 2 });

export default function Customers() {
  const { t } = useTranslation();
  const [tab, setTab]               = useState("b2b");
  const [b2bRows, setB2bRows]       = useState([]);
  const [b2bLoading, setB2bLoading] = useState(true);
  const [b2bError, setB2bError]     = useState(false);
  const [search, setSearch]         = useState("");
  const [selected, setSelected]     = useState(null);

  const fetchB2BCustomers = async () => {
    setB2bLoading(true);
    setB2bError(false);
    try {
      const res = await fetch("http://localhost:5002/api/customers?type=b2b", { cache: "no-store" });
      const data = await res.json();
      console.log('B2B fetch result:', data.customers?.length, 'customers');
      setB2bRows(data.customers || []);
    } catch (err) {
      console.error("Failed to fetch B2B customers:", err);
      setB2bError(true);
    } finally {
      setB2bLoading(false);
    }
  };

  // Fetch on every mount (navigation to /customers remounts and triggers this)
  useEffect(() => {
    fetchB2BCustomers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch when tab switches back to b2b
  useEffect(() => {
    if (tab === "b2b") fetchB2BCustomers();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredB2b = b2bRows.filter((row) =>
    !search || (row.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredD2c = D2C_ROWS.filter((row) =>
    !search || (row.name || "").toLowerCase().includes(search.toLowerCase())
  );

  console.log('Rendering Customers, b2bCustomers count:', b2bRows.length)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t("customers.title")}</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">{t("customers.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchB2BCustomers}
            className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2.5 rounded hover:bg-we-warm-white transition-colors"
            style={{ border: "1px solid #E8E5E0" }}
          >
            ↻ {t("common.refresh")}
          </button>
          <button className="inline-flex items-center gap-2 font-sans text-xs tracking-widest uppercase bg-we-black text-we-soft-white px-5 py-2.5 rounded">
            <Plus size={13} /> {t("customers.add_customer")}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {[{ id: "b2b", key: "customers.tab_b2b" }, { id: "d2c", key: "customers.tab_d2c" }].map((item) => (
          <button
            key={item.id}
            onClick={() => { setTab(item.id); setSearch(""); }}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors ${
              tab === item.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t(item.key)}
          </button>
        ))}
      </div>

      {/* ── B2B Tab ── */}
      {tab === "b2b" && (
        <div className="space-y-6">
          <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0", overflow: "hidden" }}>
            {/* Toolbar */}
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("customers.b2b_register")}</p>
              <div className="flex gap-2 items-center">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-2 text-we-mid-gray" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("customers.search_company")}
                    className="text-sm font-sans text-we-charcoal placeholder-we-mid-gray pl-8 pr-3 h-8 rounded bg-we-soft-white"
                    style={{ border: "1px solid #E8E5E0" }}
                  />
                </div>
                <button className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase text-we-charcoal px-3 h-8 rounded hover:bg-we-warm-white transition-colors" style={{ border: "1px solid #E8E5E0" }}>
                  <Download size={13} />
                </button>
              </div>
            </div>

            {b2bLoading ? (
              <div className="px-6 py-10 text-center font-sans text-sm text-we-mid-gray">{t("common.loading")}</div>
            ) : b2bError ? (
              <div className="px-6 py-12 text-center space-y-3">
                <p className="font-sans text-sm text-we-charcoal">{t("common.error")}</p>
                <button
                  onClick={fetchB2BCustomers}
                  className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded hover:bg-we-warm-white transition-colors"
                  style={{ border: "1px solid #E8E5E0" }}
                >
                  {t("common.filter")} ↺
                </button>
              </div>
            ) : filteredB2b.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <p className="font-sans text-sm text-we-charcoal">{b2bRows.length === 0 ? t("customers.empty_b2b") : t("customers.no_match")}</p>
                {b2bRows.length === 0 && (
                  <p className="font-sans text-xs text-we-mid-gray">{t("customers.empty_b2b_hint")}</p>
                )}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", minWidth: 1100 }}>
                  <colgroup>
                    <col style={{ width: 200 }} />{/* Name */}
                    <col style={{ width: 130 }} />{/* Category */}
                    <col style={{ width: 120 }} />{/* Neighborhood */}
                    <col style={{ width: 130 }} />{/* City·State */}
                    <col style={{ width: 130 }} />{/* Phone */}
                    <col style={{ width: 180 }} />{/* Email */}
                    <col style={{ width: 140 }} />{/* Website */}
                    <col style={{ width: 70 }} /> {/* Rating */}
                    <col style={{ width: 70 }} /> {/* Reviews */}
                    <col style={{ width: 100 }} />{/* Status */}
                    <col style={{ width: 100 }} />{/* Enrichment */}
                    <col style={{ width: 100 }} />{/* Imported */}
                    <col style={{ width: 60 }} /> {/* Actions */}
                  </colgroup>
                  <thead>
                    <tr>
                      <th style={stickyTh(0)}>{t("sales.col_name")}</th>
                      <th style={thBase}>{t("sales.col_category")}</th>
                      <th style={thBase}>{t("sales.col_neighborhood")}</th>
                      <th style={thBase}>{t("sales.col_location")}</th>
                      <th style={thBase}>{t("sales.col_phone")}</th>
                      <th style={thBase}>{t("sales.col_email")}</th>
                      <th style={thBase}>{t("sales.col_website")}</th>
                      <th style={thBase}>{t("sales.col_rating")}</th>
                      <th style={thBase}>{t("sales.col_reviews")}</th>
                      <th style={thBase}>{t("common.status")}</th>
                      <th style={thBase}>{t("sales.col_enrichment")}</th>
                      <th style={thBase}>{t("customers.imported_at")}</th>
                      <th style={thBase}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredB2b.map((row, i) => {
                      const rowBg = i % 2 === 0 ? "#FFFFFF" : "#F0EDE8";
                      const statusKey = row.status || row.lead_status || "new";
                      return (
                        <tr
                          key={row.place_id || row.id || i}
                          onClick={() => setSelected(row)}
                          style={{ cursor: "pointer" }}
                        >
                          <td style={{ ...stickyTd(0, rowBg), fontFamily: "DM Sans", fontSize: 13, fontWeight: 600, color: "#111110", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {row.name || "—"}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            {(() => { const category = row.category || row.tipo || null; return category && category !== "none" && category !== "None"
                              ? <span style={{ background: "#F0EDE8", color: "#6B6868", fontFamily: "DM Sans", fontSize: 11, padding: "3px 9px", borderRadius: 999, textTransform: "uppercase" }}>{category}</span>
                              : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>; })()}
                          </td>
                          <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 13, color: "#6B6868", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {row.neighborhood || "—"}
                          </td>
                          <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 13, color: "#6B6868" }}>
                            {[row.city, row.state].filter(Boolean).join(" · ") || "—"}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            {row.phone ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{ fontFamily: "DM Sans", fontSize: 13, color: "#C9A84C" }}>{row.phone}</span>
                                {phoneToWhatsApp(row.phone) && (
                                  <a href={phoneToWhatsApp(row.phone)} target="_blank" rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()} title="Open WhatsApp"
                                    style={{ display: "inline-flex", alignItems: "center", color: "#25D366", flexShrink: 0 }}>
                                    {WA_ICON}
                                  </a>
                                )}
                              </div>
                            ) : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            {(() => { const email = row.company_email || row.email || null; return email
                              ? <a href={`mailto:${email}`} onClick={(e) => e.stopPropagation()} style={{ fontFamily: "DM Sans", fontSize: 12, color: "#C9A84C", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", display: "block", maxWidth: 170 }}>{email}</a>
                              : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>; })()}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            {(() => { const website = row.website || row.site || null; return website
                              ? <a href={website} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "DM Sans", fontSize: 12, color: "#6B6868", textDecoration: "none", overflow: "hidden", maxWidth: 120 }}>
                                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{website.replace(/^https?:\/\/(www\.)?/, "")}</span>
                                  <ExternalLink size={11} style={{ flexShrink: 0 }} />
                                </a>
                              : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>; })()}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            {row.rating ? (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                <Star size={11} fill="#C9A84C" stroke="none" />
                                <span style={{ fontFamily: "DM Mono, monospace", fontSize: 12, color: "#111110" }}>{row.rating}</span>
                              </span>
                            ) : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>}
                          </td>
                          <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Mono, monospace", fontSize: 12, color: "#6B6868" }}>
                            {row.rating_count || "—"}
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            <StatusPill status={statusKey} label={t(`customers.status_${statusKey}`, statusKey)} />
                          </td>
                          <td style={{ ...tdBase, background: rowBg }}>
                            <EnrichmentPill status={row.enrichment_status} t={t} />
                          </td>
                          <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 12, color: "#9E9B96" }}>
                            {row.imported_at ? row.imported_at.slice(0, 10) : "—"}
                          </td>
                          <td style={{ ...tdBase, background: rowBg, textAlign: "center" }}>
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelected(row); }}
                              style={{ fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "#C9A84C", background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}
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
            )}
          </div>

          {/* Philosophy quote */}
          <blockquote className="px-6 py-5 bg-we-warm-white rounded-md">
            <p className="font-display font-light text-lg text-we-charcoal italic tracking-wide">
              "A hidratação é o fundamento do bem-estar. Cuidar da sua distribuição é cuidar da experiência."
            </p>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mt-3">
              Water Ever — Filosofia de parceria B2B
            </p>
          </blockquote>
        </div>
      )}

      {/* ── D2C Tab ── */}
      {tab === "d2c" && (
        <div className="space-y-6">
          <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0", overflow: "hidden" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("customers.d2c_register")}</p>
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2 text-we-mid-gray" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("customers.search_company")}
                  className="text-sm font-sans text-we-charcoal placeholder-we-mid-gray pl-8 pr-3 h-8 rounded bg-we-soft-white"
                  style={{ border: "1px solid #E8E5E0" }}
                />
              </div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
                <thead>
                  <tr>
                    {[
                      t("sales.col_name"),
                      t("sales.col_location"),
                      t("sales.col_phone"),
                      t("customers.d2c_plan"),
                      "Newsletter",
                      t("customers.source"),
                      "LTV",
                      t("common.status"),
                      "",
                    ].map((h, i) => (
                      <th key={i} style={thBase}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredD2c.map((row, i) => {
                    const rowBg = i % 2 === 0 ? "#FFFFFF" : "#F0EDE8";
                    return (
                      <tr key={row.place_id || i} onClick={() => setSelected({ ...row, _isD2C: true })} style={{ cursor: "pointer" }}>
                        <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 13, fontWeight: 600, color: "#111110" }}>{row.name}</td>
                        <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 13, color: "#6B6868" }}>{[row.city, row.state].filter(Boolean).join(" · ")}</td>
                        <td style={{ ...tdBase, background: rowBg }}>
                          {row.phone ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ fontFamily: "DM Sans", fontSize: 13, color: "#C9A84C" }}>{row.phone}</span>
                              {phoneToWhatsApp(row.phone) && (
                                <a href={phoneToWhatsApp(row.phone)} target="_blank" rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()} title="Open WhatsApp"
                                  style={{ display: "inline-flex", alignItems: "center", color: "#25D366", flexShrink: 0 }}>
                                  {WA_ICON}
                                </a>
                              )}
                            </div>
                          ) : <span style={{ color: "#B0ADA8", fontFamily: "DM Sans", fontSize: 13 }}>—</span>}
                        </td>
                        <td style={{ ...tdBase, background: rowBg }}>
                          {row.plan && <span style={{ background: "#F5EDD6", color: "#8A6820", fontFamily: "DM Sans", fontSize: 11, padding: "3px 9px", borderRadius: 999 }}>{row.plan}</span>}
                        </td>
                        <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 13, color: row.newsletter ? "#3B8C50" : "#B0ADA8" }}>
                          {row.newsletter ? t("common.yes") : t("common.no")}
                        </td>
                        <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Sans", fontSize: 12, color: "#6B6868" }}>{row.source || "—"}</td>
                        <td style={{ ...tdBase, background: rowBg, fontFamily: "DM Mono, monospace", fontSize: 13, color: "#111110" }}>{row.ltv || "—"}</td>
                        <td style={{ ...tdBase, background: rowBg }}>
                          <StatusPill status={row.status} label={t(`customers.status_${row.status}`, row.status)} />
                        </td>
                        <td style={{ ...tdBase, background: rowBg, textAlign: "center" }}>
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelected({ ...row, _isD2C: true }); }}
                            style={{ fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "#C9A84C", background: "none", border: "none", cursor: "pointer" }}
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
          </div>
        </div>
      )}

      {/* CustomerProfile slide-over */}
      {selected && (
        <CustomerProfile
          customer={selected}
          isD2C={!!selected._isD2C}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
