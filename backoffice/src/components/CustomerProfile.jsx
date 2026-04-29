import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { X, Mail, Edit2, Star, RefreshCw } from "lucide-react";
import { phoneToWhatsApp } from "../utils/format";

const PIPELINE_STEPS = ["new", "contacted", "replied", "qualified", "closed"];

function maskCNPJ(cnpj) {
  if (!cnpj) return "";
  const d = cnpj.replace(/\D/g, "");
  if (d.length !== 14) return cnpj;
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12)}`;
}

function extractNeighborhood(customer) {
  if (customer.neighborhood) return customer.neighborhood;
  const addr = customer.address || "";
  if (addr.includes(" - ")) {
    const part = addr.split(" - ")[1]?.split(",")[0]?.trim();
    if (part && part.length > 2 && !part.match(/^\d/) && !part.isupper?.()) return part;
  }
  return "";
}

function Initials({ name }) {
  const parts = (name || "?").trim().split(/\s+/);
  const letters = parts.length >= 2
    ? parts[0][0] + parts[parts.length - 1][0]
    : parts[0].slice(0, 2);
  return (
    <div style={{
      width: 56, height: 56, borderRadius: "50%",
      background: "#F5EDD6", border: "1px solid #C9A84C",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "Cormorant Garamond, serif", fontSize: 22, fontWeight: 500,
      color: "#8A6820", letterSpacing: 1, flexShrink: 0,
    }}>
      {letters.toUpperCase()}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ borderTop: "1px solid #E8E5E0", paddingTop: 20, marginTop: 20 }}>
      <p style={{ fontFamily: "DM Sans", fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9E9B96", marginBottom: 12 }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function Field({ label, value, children }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#9E9B96", marginBottom: 2 }}>{label}</p>
      {children || <p style={{ fontFamily: "DM Sans", fontSize: 13, color: "#111110" }}>{value || "—"}</p>}
    </div>
  );
}

function EnrichmentBadge({ status, t }) {
  const map = {
    full:    { bg: "#EDF6EF", color: "#3B8C50", label: t("sales.enrichment_full") },
    partial: { bg: "#F5EDD6", color: "#8A6820", label: t("sales.enrichment_partial") },
    none:    { bg: "#F0EDE8", color: "#B0ADA8", label: t("sales.enrichment_not_found") },
  };
  const s = map[status] || map.none;
  return (
    <span style={{ background: s.bg, color: s.color, fontFamily: "DM Sans", fontSize: 11, fontWeight: 500, padding: "3px 9px", borderRadius: 999 }}>
      {s.label}
    </span>
  );
}

export default function CustomerProfile({ customer: initialCustomer, onClose, isD2C = false }) {
  const { t } = useTranslation();
  const [customer, setCustomer]   = useState(initialCustomer);
  const [notes, setNotes]         = useState(initialCustomer.notes || "");
  const [notesSaved, setNotesSaved] = useState(false);
  const [status, setStatus]       = useState(initialCustomer.status || initialCustomer.lead_status || "new");
  const [enriching, setEnriching]     = useState(false);
  const [findingEmail, setFindingEmail] = useState(false);
  const [emailNotFound, setEmailNotFound] = useState(false);

  const neighborhood = extractNeighborhood(customer);

  const saveNotes = useCallback(async () => {
    const id = customer.place_id || customer.id;
    if (!id) return;
    await fetch(`http://localhost:5002/api/customers/${id}/notes`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  }, [customer, notes]);

  const updateStatus = useCallback(async (newStatus) => {
    const id = customer.place_id || customer.id;
    if (!id) return;
    setStatus(newStatus);
    await fetch(`http://localhost:5002/api/customers/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
  }, [customer]);

  const handleFindEmail = useCallback(async () => {
    const place_id = customer.place_id;
    if (!place_id) return;
    setFindingEmail(true);
    setEmailNotFound(false);
    try {
      const resp = await fetch("http://localhost:5002/api/leads/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_id }),
      });
      const data = await resp.json();
      if (data.status === "ok" && data.lead?.company_email) {
        setCustomer((prev) => ({ ...prev, company_email: data.lead.company_email }));
      } else {
        setEmailNotFound(true);
      }
    } catch (e) {
      console.error("[CustomerProfile] find email error:", e);
      setEmailNotFound(true);
    } finally {
      setFindingEmail(false);
    }
  }, [customer]);

  const handleEnrich = useCallback(async () => {
    const place_id = customer.place_id;
    if (!place_id) return;
    setEnriching(true);
    try {
      const resp = await fetch("http://localhost:5002/api/leads/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_id }),
      });
      const data = await resp.json();
      if (data.status === "ok" && data.lead) {
        setCustomer((prev) => ({ ...prev, ...data.lead }));
      }
    } catch (e) {
      console.error("[CustomerProfile] enrich error:", e);
    } finally {
      setEnriching(false);
    }
  }, [customer]);

  const stepIndex = PIPELINE_STEPS.indexOf(status);

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(17,17,16,0.35)", zIndex: 40 }} />

      {/* Slide-over panel */}
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, width: 520,
        background: "#FFFFFF", zIndex: 50,
        display: "flex", flexDirection: "column",
        boxShadow: "-4px 0 32px rgba(0,0,0,0.12)",
      }}>
        {/* Header */}
        <div style={{ padding: "24px 28px 20px", borderBottom: "1px solid #E8E5E0", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <Initials name={customer.name} />
              <div>
                <p style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 20, fontWeight: 500, color: "#111110", lineHeight: 1.2 }}>
                  {customer.name || "—"}
                </p>
                <p style={{ fontFamily: "DM Sans", fontSize: 12, color: "#6B6868", marginTop: 3 }}>
                  {customer.category || (isD2C ? customer.plan || "—" : "—")}
                </p>
              </div>
            </div>
            <button onClick={onClose} style={{ color: "#9E9B96", padding: 4, cursor: "pointer" }}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 28px 20px" }}>

          {/* Contact Info */}
          <Section title={t("customers.contact_info")}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
              <Field label={t("sales.col_phone")} value={customer.phone} />
              <Field label={t("sales.col_location")} value={[customer.city, customer.state].filter(Boolean).join(" · ")} />
              <Field label={t("sales.col_address")} value={customer.address} />
              <Field label={t("sales.col_neighborhood")} value={neighborhood || "—"} />
              <div style={{ marginBottom: 10 }}>
                <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#9E9B96", marginBottom: 2 }}>{t("sales.col_email")}</p>
                {customer.company_email
                  ? <a href={`mailto:${customer.company_email}`} style={{ fontFamily: "DM Sans", fontSize: 13, color: "#C9A84C", textDecoration: "none" }}>{customer.company_email}</a>
                  : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <p style={{ fontFamily: "DM Sans", fontSize: 13, color: "#B0ADA8" }}>—</p>
                      {customer.place_id && (
                        <button
                          onClick={handleFindEmail}
                          disabled={findingEmail}
                          style={{
                            display: "inline-flex", alignItems: "center", gap: 4,
                            fontFamily: "DM Sans", fontSize: 11, fontWeight: 500,
                            letterSpacing: "0.05em", textTransform: "uppercase",
                            color: findingEmail ? "#B0ADA8" : "#9E9B96",
                            background: "none", border: "1px solid #E8E5E0",
                            borderRadius: 4, padding: "3px 9px", cursor: findingEmail ? "not-allowed" : "pointer",
                          }}
                        >
                          <RefreshCw size={9} style={{ animation: findingEmail ? "spin 1s linear infinite" : "none" }} />
                          {findingEmail ? t("common.loading") : t("customers.find_email")}
                        </button>
                      )}
                      {emailNotFound && (
                        <span style={{ fontFamily: "DM Sans", fontSize: 11, color: "#B0ADA8" }}>
                          {t("sales.email_not_found")}
                        </span>
                      )}
                    </div>
                  )}
              </div>
              {customer.website && (
                <div style={{ marginBottom: 10 }}>
                  <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#9E9B96", marginBottom: 2 }}>{t("sales.col_website")}</p>
                  <a href={customer.website} target="_blank" rel="noopener noreferrer"
                    style={{ fontFamily: "DM Sans", fontSize: 13, color: "#C9A84C", textDecoration: "none" }}>
                    {customer.website.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                </div>
              )}
            </div>
            {(customer.rating || customer.rating_count) && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2, marginBottom: 8 }}>
                <Star size={13} fill="#C9A84C" stroke="none" />
                <span style={{ fontFamily: "DM Mono, monospace", fontSize: 13, color: "#111110" }}>{customer.rating || "—"}</span>
                {customer.rating_count && (
                  <span style={{ fontFamily: "DM Sans", fontSize: 12, color: "#9E9B96" }}>({customer.rating_count})</span>
                )}
              </div>
            )}
          </Section>

          {/* Business Details (B2B only) */}
          {!isD2C && (
            <Section title={t("customers.business_details")}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
                <Field label={t("customers.legal_name")} value={customer.company_name} />

                {/* CNPJ with mask */}
                <div style={{ marginBottom: 10 }}>
                  <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#9E9B96", marginBottom: 2 }}>CNPJ</p>
                  <p style={{ fontFamily: "DM Mono, monospace", fontSize: 13, color: "#111110" }}>
                    {maskCNPJ(customer.cnpj) || "—"}
                  </p>
                </div>

                <Field label={t("customers.company_size")} value={customer.company_size} />

                {/* Enrichment status + Enrich button */}
                <div style={{ marginBottom: 10 }}>
                  <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#9E9B96", marginBottom: 6 }}>{t("sales.col_enrichment")}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <EnrichmentBadge status={customer.enrichment_status} t={t} />
                    {(customer.enrichment_status === "partial" || customer.enrichment_status === "none" || !customer.enrichment_status) && (
                      <button
                        onClick={handleEnrich}
                        disabled={enriching}
                        style={{
                          display: "inline-flex", alignItems: "center", gap: 5,
                          fontFamily: "DM Sans", fontSize: 11, fontWeight: 500,
                          letterSpacing: "0.06em", textTransform: "uppercase",
                          color: enriching ? "#B0ADA8" : "#C9A84C",
                          background: "none", border: "1px solid #E8E5E0",
                          borderRadius: 4, padding: "4px 10px", cursor: enriching ? "not-allowed" : "pointer",
                        }}
                      >
                        <RefreshCw size={10} style={{ animation: enriching ? "spin 1s linear infinite" : "none" }} />
                        {enriching ? t("common.loading") : t("customers.enrich_data")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </Section>
          )}

          {/* D2C plan info */}
          {isD2C && customer.plan && (
            <Section title={t("customers.d2c_plan")}>
              <Field label={t("customers.plan")} value={customer.plan} />
              {customer.ltv && <Field label="LTV" value={customer.ltv} />}
            </Section>
          )}

          {/* Acquisition */}
          <Section title={t("customers.acquisition")}>
            <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 14 }}>
              {PIPELINE_STEPS.map((step, i) => {
                const active = i <= stepIndex;
                const current = i === stepIndex;
                return (
                  <div key={step} style={{ display: "flex", alignItems: "center", flex: i < PIPELINE_STEPS.length - 1 ? 1 : "none" }}>
                    <button
                      onClick={() => updateStatus(step)}
                      title={t(`customers.status_${step}`, step)}
                      style={{
                        width: 28, height: 28, borderRadius: "50%",
                        background: active ? (current ? "#C9A84C" : "#F5EDD6") : "#F0EDE8",
                        border: current ? "2px solid #C9A84C" : "1px solid #E8E5E0",
                        cursor: "pointer", flexShrink: 0,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: "DM Sans", fontSize: 9, fontWeight: 600,
                        color: active ? (current ? "#FFF" : "#8A6820") : "#B0ADA8",
                        letterSpacing: "0.05em", textTransform: "uppercase",
                      }}
                    >
                      {i + 1}
                    </button>
                    {i < PIPELINE_STEPS.length - 1 && (
                      <div style={{ flex: 1, height: 2, background: active && i < stepIndex ? "#C9A84C" : "#E8E5E0" }} />
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {PIPELINE_STEPS.map((step) => (
                <span key={step} style={{ fontFamily: "DM Sans", fontSize: 10, color: step === status ? "#8A6820" : "#B0ADA8", fontWeight: step === status ? 600 : 400 }}>
                  {t(`customers.status_${step}`, step)}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
              <Field label={t("customers.imported_at")} value={customer.imported_at ? customer.imported_at.slice(0, 10) : "—"} />
              <Field label={t("common.status")} value={t(`customers.status_${status}`, status)} />
            </div>
          </Section>

          {/* Notes */}
          <Section title={t("customers.notes")}>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={saveNotes}
              placeholder={t("customers.notes_placeholder")}
              rows={4}
              style={{
                width: "100%", fontFamily: "DM Sans", fontSize: 13, color: "#111110",
                background: "#F8F6F3", border: "1px solid #E8E5E0", borderRadius: 6,
                padding: "10px 12px", resize: "vertical", outline: "none", boxSizing: "border-box",
              }}
            />
            {notesSaved && (
              <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#8A6820", marginTop: 4 }}>
                {t("common.success")}
              </p>
            )}
          </Section>

          {/* Activity */}
          <Section title={t("customers.activity")}>
            <p style={{ fontFamily: "DM Sans", fontSize: 13, color: "#9E9B96", textAlign: "center", padding: "16px 0" }}>
              {t("customers.no_activity")}
            </p>
          </Section>
        </div>

        {/* Footer */}
        <div style={{ borderTop: "1px solid #E8E5E0", padding: "16px 28px", display: "flex", gap: 10, flexShrink: 0, background: "#FFF" }}>
          {customer.company_email && (
            <a href={`mailto:${customer.company_email}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "DM Sans", fontSize: 12, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase", color: "#6B6868", padding: "8px 14px", border: "1px solid #E8E5E0", borderRadius: 4, textDecoration: "none" }}>
              <Mail size={13} /> {t("customers.send_email")}
            </a>
          )}
          {(() => {
            const waLink = phoneToWhatsApp(customer.phone);
            return (
              <a
                href={waLink || "#"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={!waLink ? (e) => e.preventDefault() : undefined}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  fontFamily: "DM Sans", fontSize: 12, fontWeight: 500,
                  letterSpacing: "0.06em", textTransform: "uppercase",
                  color: waLink ? "#25D366" : "#B0ADA8",
                  padding: "8px 14px", border: "1px solid #D0C5B2",
                  borderRadius: 4, textDecoration: "none",
                  cursor: waLink ? "pointer" : "not-allowed", background: "white",
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {t("common.send_whatsapp")}
              </a>
            );
          })()}
          <div style={{ flex: 1 }} />
          <button onClick={saveNotes}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "DM Sans", fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#FFF", background: "#111110", padding: "8px 18px", borderRadius: 4, border: "none", cursor: "pointer" }}>
            <Edit2 size={13} /> {t("common.save")}
          </button>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
