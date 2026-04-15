import { useState, useRef } from "react";
import { Search, Star, X, ChevronDown } from "lucide-react";
import LeadResults from "./LeadResults";

// ─── Constants ───────────────────────────────────────────────────────────────

const COUNTRIES = [
  { code: "BR", label: "Brasil 🇧🇷" },
  { code: "PT", label: "Portugal 🇵🇹" },
  { code: "US", label: "USA 🇺🇸" },
];

const BR_STATES = ["SP","RJ","MG","RS","PR","SC","BA","GO","DF","PE","CE","AM","PA"];

const CATEGORIES = [
  "Academia",
  "Pilates Studio",
  "Yoga Studio",
  "Café Premium",
  "Natural Store",
  "Wellness Space",
  "Spa",
  "Hotel",
  "Resort",
];

// ─── Style tokens ─────────────────────────────────────────────────────────────

const inputBase = {
  height: 44,
  borderRadius: 8,
  fontFamily: "DM Sans, sans-serif",
  fontSize: 14,
  color: "#3A3838",
  background: "#FFFFFF",
  width: "100%",
  paddingLeft: 14,
  paddingRight: 14,
  outline: "none",
  transition: "border 150ms",
  boxSizing: "border-box",
};

const labelStyle = {
  fontFamily: "DM Sans, sans-serif",
  fontSize: 10,
  fontWeight: 500,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  color: "#B0ADA8",
  display: "block",
  marginBottom: 6,
};

// ─── Micro-components ─────────────────────────────────────────────────────────

/** Single-select dropdown with gold focus */
function GoldSelect({ value, onChange, children }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        style={{
          ...inputBase,
          border: focused ? "1.5px solid #C9A84C" : "1px solid #D0C5B2",
          appearance: "none",
          cursor: "pointer",
          paddingRight: 36,
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-we-mid-gray" />
    </div>
  );
}

/** Multi-select state dropdown with checkboxes */
function StateMultiSelect({ selected, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const toggle = (s) => {
    onChange(selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]);
  };
  const clearAll = (e) => { e.stopPropagation(); onChange([]); };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          ...inputBase,
          border: open ? "1.5px solid #C9A84C" : "1px solid #D0C5B2",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          cursor: "pointer",
          paddingRight: 12,
        }}
      >
        <span style={{ color: selected.length ? "#3A3838" : "#B0ADA8" }}>
          {selected.length === 0
            ? "Selecione estados…"
            : `${selected.length} estado${selected.length > 1 ? "s" : ""} selecionado${selected.length > 1 ? "s" : ""}`}
        </span>
        <span className="flex items-center gap-1">
          {selected.length > 0 && (
            <span
              onClick={clearAll}
              style={{ fontSize: 11, color: "#B0ADA8", cursor: "pointer", lineHeight: 1 }}
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown size={13} className="text-we-mid-gray" />
        </span>
      </button>

      {open && (
        <div
          className="absolute z-50 w-full bg-white rounded-md mt-1 shadow-md overflow-auto"
          style={{ border: "1px solid #D0C5B2", maxHeight: 220 }}
        >
          {BR_STATES.map((s) => (
            <label
              key={s}
              className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-[#F8F6F3]"
              style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#3A3838" }}
            >
              <input
                type="checkbox"
                className="accent-we-gold"
                checked={selected.includes(s)}
                onChange={() => toggle(s)}
              />
              {s}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

/** City tag input — type + Enter or comma to add */
function CityTagInput({ cities, onChange }) {
  const [draft, setDraft] = useState("");

  const addCity = (raw) => {
    const trimmed = raw.trim();
    if (trimmed && !cities.includes(trimmed)) {
      onChange([...cities, trimmed]);
    }
    setDraft("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addCity(draft);
    } else if (e.key === "Backspace" && draft === "" && cities.length > 0) {
      onChange(cities.slice(0, -1));
    }
  };

  const removeCity = (city) => onChange(cities.filter((c) => c !== city));

  return (
    <div
      style={{
        minHeight: 44,
        borderRadius: 8,
        border: "1px solid #D0C5B2",
        background: "#FFFFFF",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        cursor: "text",
        transition: "border 150ms",
        boxSizing: "border-box",
      }}
      onClick={(e) => e.currentTarget.querySelector("input")?.focus()}
    >
      {cities.map((city) => (
        <span
          key={city}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            background: "#F5EDD6",
            color: "#8A6820",
            fontFamily: "DM Sans, sans-serif",
            fontSize: 12,
            fontWeight: 500,
            padding: "3px 8px 3px 10px",
            borderRadius: 999,
          }}
        >
          {city}
          <button type="button" onClick={() => removeCity(city)} style={{ lineHeight: 0, color: "#C9A84C", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <X size={11} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => { if (draft.trim()) addCity(draft); }}
        placeholder={cities.length === 0 ? "Digite uma cidade e pressione Enter…" : ""}
        style={{
          flex: 1,
          minWidth: 160,
          border: "none",
          outline: "none",
          background: "transparent",
          fontFamily: "DM Sans, sans-serif",
          fontSize: 14,
          color: "#3A3838",
        }}
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LeadGeneration({ onImport }) {
  const [country, setCountry]     = useState("BR");
  const [states, setStates]       = useState([]);
  const [cities, setCities]       = useState([]);
  const [radius, setRadius]       = useState(25);
  const [categories, setCategories] = useState([]);
  const [minRating, setMinRating] = useState(4.0);

  const [loading, setLoading]   = useState(false);
  const [leads, setLeads]       = useState(null);   // null = not searched yet
  const [error, setError]       = useState("");

  const canSearch = cities.length > 0 && categories.length > 0 && !loading;

  const toggleCategory = (cat) =>
    setCategories((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);

  const handleSearch = async () => {
    if (!canSearch) return;
    setLoading(true);
    setError("");
    setLeads(null);

    try {
      const resp = await fetch("http://localhost:5002/api/leads/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countries: [country],
          states,
          cities,
          radius_km: radius,
          categories,
          min_rating: minRating,
        }),
      });

      const data = await resp.json();

      if (!resp.ok || data.status === "error") {
        setError(data.message || "Erro ao buscar leads. Verifique a API.");
      } else {
        setLeads(data.leads || []);
      }
    } catch (e) {
      setError("Não foi possível conectar ao servidor. Verifique se a API está rodando.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Search form ── */}
      <div className="bg-we-pure-white rounded-md p-8 max-w-2xl" style={{ border: "1px solid #E8E5E0" }}>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-6">
          Parâmetros de busca
        </p>

        <div className="grid grid-cols-2 gap-5">

          {/* Country */}
          <div className="col-span-2">
            <label style={labelStyle}>País</label>
            <GoldSelect value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </GoldSelect>
          </div>

          {/* States multi-select */}
          <div className="col-span-2">
            <label style={labelStyle}>Estados</label>
            <StateMultiSelect selected={states} onChange={setStates} />
          </div>

          {/* Cities tag input */}
          <div className="col-span-2">
            <label style={labelStyle}>Cidades</label>
            <CityTagInput cities={cities} onChange={setCities} />
            {cities.length === 0 && (
              <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#B0ADA8", marginTop: 4 }}>
                Adicione ao menos uma cidade para buscar.
              </p>
            )}
          </div>

          {/* Radius slider */}
          <div className="col-span-2">
            <label style={labelStyle}>
              Raio de busca —{" "}
              <span style={{ color: "#C9A84C", fontWeight: 500 }}>{radius} km</span>
            </label>
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-we-mid-gray">1km</span>
              <input
                type="range"
                min={1}
                max={100}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="flex-1 accent-we-gold"
                style={{ height: 4, cursor: "pointer" }}
              />
              <span className="font-mono text-xs text-we-mid-gray">100km</span>
            </div>
          </div>

          {/* Category pills */}
          <div className="col-span-2">
            <label style={labelStyle}>Categoria (múltipla seleção)</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {CATEGORIES.map((cat) => {
                const active = categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    style={{
                      fontFamily: "DM Sans, sans-serif",
                      fontSize: 12,
                      fontWeight: 500,
                      letterSpacing: "0.04em",
                      padding: "6px 14px",
                      borderRadius: 999,
                      border: active ? "1px solid #C9A84C" : "1px solid #D0C5B2",
                      background: active ? "#C9A84C" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#6B6868",
                      cursor: "pointer",
                      transition: "all 150ms",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            {categories.length === 0 && (
              <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#B0ADA8", marginTop: 4 }}>
                Selecione ao menos uma categoria.
              </p>
            )}
          </div>

          {/* Min Rating */}
          <div className="col-span-2">
            <label style={labelStyle}>Rating mínimo Google</label>
            <div className="flex items-center gap-3 mt-1">
              {[3.0, 3.5, 4.0, 4.5, 5.0].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setMinRating(r)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: minRating === r ? "1.5px solid #C9A84C" : "1px solid #D0C5B2",
                    background: minRating === r ? "#F5EDD6" : "#FFFFFF",
                    cursor: "pointer",
                    transition: "all 150ms",
                  }}
                >
                  <Star
                    size={13}
                    fill={minRating === r ? "#C9A84C" : "none"}
                    style={{ color: minRating === r ? "#C9A84C" : "#B0ADA8" }}
                  />
                  <span
                    style={{
                      fontFamily: "DM Mono, monospace",
                      fontSize: 12,
                      color: minRating === r ? "#8A6820" : "#6B6868",
                      fontWeight: 500,
                    }}
                  >
                    {r.toFixed(1)}+
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search button */}
        <button
          onClick={handleSearch}
          disabled={!canSearch}
          style={{
            marginTop: 28,
            width: "100%",
            height: 44,
            borderRadius: 8,
            background: canSearch ? "#111110" : "#E8E5E0",
            color: canSearch ? "#FFFFFF" : "#B0ADA8",
            fontFamily: "DM Sans, sans-serif",
            fontSize: 13,
            fontWeight: 500,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            border: "none",
            cursor: canSearch ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            transition: "background 150ms, color 150ms",
          }}
        >
          {loading ? (
            <>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  border: "2px solid rgba(255,255,255,0.3)",
                  borderTopColor: "#FFFFFF",
                  animation: "spin 0.7s linear infinite",
                  display: "inline-block",
                }}
              />
              Buscando…
            </>
          ) : (
            <>
              <Search size={15} />
              Buscar Leads
            </>
          )}
        </button>

        {/* Inline error */}
        {error && (
          <p style={{ fontFamily: "DM Sans", fontSize: 12, color: "#C0504D", marginTop: 10, textAlign: "center" }}>
            {error}
          </p>
        )}
      </div>

      {/* ── Results ── */}
      {leads !== null && (
        <div className="space-y-3">
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">
            Resultados — {cities.join(", ")}
            {states.length > 0 && ` · ${states.join(", ")}`}
            {` · ${radius}km · ★ ${minRating.toFixed(1)}+`}
          </p>
          <LeadResults leads={leads} onImport={onImport} />
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
