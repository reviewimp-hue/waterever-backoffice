import { useState } from "react";
import { Search, Star } from "lucide-react";
import LeadResults, { DEMO_LEADS } from "./LeadResults";

const BR_STATES = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

const CATEGORIES = [
  "Pilates Studio",
  "Yoga Studio",
  "Café Premium",
  "Natural Store",
  "Wellness Space",
  "Spa",
  "Academia Premium",
];

// Shared input style — 44px, 8px radius, 1px #D0C5B2, DM Sans 14px
const inputStyle = {
  height: 44,
  borderRadius: 8,
  border: "1px solid #D0C5B2",
  fontFamily: "DM Sans, sans-serif",
  fontSize: 14,
  color: "#3A3838",
  background: "#FFFFFF",
  width: "100%",
  paddingLeft: 14,
  paddingRight: 14,
  outline: "none",
  transition: "border 150ms",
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

function GoldFocusInput(props) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      {...props}
      style={{
        ...inputStyle,
        border: focused ? "1.5px solid #C9A84C" : "1px solid #D0C5B2",
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}

function GoldFocusSelect({ children, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <select
      {...props}
      style={{
        ...inputStyle,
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
  );
}

export default function LeadGeneration({ onImport }) {
  const [city, setCity]         = useState("");
  const [state, setState]       = useState("SP");
  const [radius, setRadius]     = useState(5);
  const [categories, setCategories] = useState([]);
  const [minRating, setMinRating]   = useState(4.0);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading]   = useState(false);

  const toggleCategory = (cat) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSearch = () => {
    if (!city.trim()) return;
    setLoading(true);
    // Simulate API call — replace with POST /api/leads/generate
    setTimeout(() => {
      setLoading(false);
      setSearched(true);
    }, 800);
  };

  const filteredLeads = DEMO_LEADS.filter(
    (l) =>
      (categories.length === 0 || categories.includes(l.category)) &&
      l.rating >= minRating
  );

  return (
    <div className="space-y-8">
      {/* Search form */}
      <div className="bg-we-pure-white rounded-md p-8 max-w-2xl" style={{ border: "1px solid #E8E5E0" }}>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-6">
          Parâmetros de busca
        </p>

        <div className="grid grid-cols-2 gap-5">
          {/* City */}
          <div className="col-span-1">
            <label style={labelStyle}>Cidade</label>
            <GoldFocusInput
              type="text"
              placeholder="São Paulo"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          {/* State */}
          <div className="col-span-1 relative">
            <label style={labelStyle}>Estado</label>
            <div className="relative">
              <GoldFocusSelect value={state} onChange={(e) => setState(e.target.value)}>
                {BR_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </GoldFocusSelect>
              {/* Chevron */}
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-we-mid-gray" style={{ fontSize: 10 }}>
                ▾
              </span>
            </div>
          </div>

          {/* Radius slider — full width */}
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
                max={50}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="flex-1 accent-we-gold"
                style={{ height: 4, cursor: "pointer" }}
              />
              <span className="font-mono text-xs text-we-mid-gray">50km</span>
            </div>
          </div>

          {/* Category multi-select pills */}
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
                      background: active ? "#F5EDD6" : "#FFFFFF",
                      color: active ? "#8A6820" : "#6B6868",
                      cursor: "pointer",
                      transition: "all 150ms",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Min Rating star selector */}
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
                    className={minRating === r ? "text-we-gold" : "text-we-mid-gray"}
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
          disabled={!city.trim() || loading}
          style={{
            marginTop: 28,
            width: "100%",
            height: 44,
            borderRadius: 8,
            background: city.trim() ? "#C9A84C" : "#E8E5E0",
            color: city.trim() ? "#111110" : "#B0ADA8",
            fontFamily: "DM Sans, sans-serif",
            fontSize: 13,
            fontWeight: 500,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            border: "none",
            cursor: city.trim() ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            transition: "background 150ms, color 150ms",
          }}
        >
          {loading ? (
            <span style={{ opacity: 0.6 }}>Buscando…</span>
          ) : (
            <>
              <Search size={15} />
              Buscar Leads
            </>
          )}
        </button>

        {city.trim() === "" && (
          <p style={{ fontFamily: "DM Sans", fontSize: 12, color: "#B0ADA8", marginTop: 8, textAlign: "center" }}>
            Digite uma cidade para habilitar a busca
          </p>
        )}
      </div>

      {/* Results — appear below form after search */}
      {searched && (
        <div className="space-y-3">
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">
            Resultados — {city}, {state} · {radius}km
            {categories.length > 0 && ` · ${categories.join(", ")}`}
            {` · ★ ${minRating.toFixed(1)}+`}
          </p>
          <LeadResults leads={filteredLeads} onImport={onImport} />
        </div>
      )}
    </div>
  );
}
