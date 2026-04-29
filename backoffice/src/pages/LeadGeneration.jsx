import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Search, Star, X, ChevronDown, Plus } from "lucide-react";
import LeadResults from "./LeadResults";

// ─── Constants ────────────────────────────────────────────────────────────────

const COUNTRIES = [
  { code: "BR", label: "🇧🇷 Brazil" },
  { code: "PT", label: "🇵🇹 Portugal" },
  { code: "US", label: "🇺🇸 United States" },
];

const BR_STATES_FULL = [
  { abbr: "AC", name: "Acre" },
  { abbr: "AL", name: "Alagoas" },
  { abbr: "AP", name: "Amapá" },
  { abbr: "AM", name: "Amazonas" },
  { abbr: "BA", name: "Bahia" },
  { abbr: "CE", name: "Ceará" },
  { abbr: "DF", name: "Distrito Federal" },
  { abbr: "ES", name: "Espírito Santo" },
  { abbr: "GO", name: "Goiás" },
  { abbr: "MA", name: "Maranhão" },
  { abbr: "MT", name: "Mato Grosso" },
  { abbr: "MS", name: "Mato Grosso do Sul" },
  { abbr: "MG", name: "Minas Gerais" },
  { abbr: "PA", name: "Pará" },
  { abbr: "PB", name: "Paraíba" },
  { abbr: "PR", name: "Paraná" },
  { abbr: "PE", name: "Pernambuco" },
  { abbr: "PI", name: "Piauí" },
  { abbr: "RJ", name: "Rio de Janeiro" },
  { abbr: "RN", name: "Rio Grande do Norte" },
  { abbr: "RS", name: "Rio Grande do Sul" },
  { abbr: "RO", name: "Rondônia" },
  { abbr: "RR", name: "Roraima" },
  { abbr: "SC", name: "Santa Catarina" },
  { abbr: "SP", name: "São Paulo" },
  { abbr: "SE", name: "Sergipe" },
  { abbr: "TO", name: "Tocantins" },
];

const CITIES_BY_STATE = {
  SP: ["São Paulo", "Campinas", "Santos", "Ribeirão Preto", "São José dos Campos", "Sorocaba", "Osasco", "São Bernardo do Campo", "Santo André", "Guarulhos"],
  RJ: ["Rio de Janeiro", "Niterói", "Petrópolis", "Volta Redonda", "Nova Iguaçu", "Campos dos Goytacazes"],
  MG: ["Belo Horizonte", "Uberlândia", "Contagem", "Juiz de Fora", "Betim", "Montes Claros", "Ribeirão das Neves"],
  RS: ["Porto Alegre", "Caxias do Sul", "Pelotas", "Canoas", "Santa Maria", "Gravataí"],
  PR: ["Curitiba", "Londrina", "Maringá", "Ponta Grossa", "Cascavel", "São José dos Pinhais"],
  SC: ["Florianópolis", "Joinville", "Blumenau", "São José", "Criciúma", "Chapecó"],
  BA: ["Salvador", "Feira de Santana", "Vitória da Conquista", "Camaçari", "Ilhéus"],
  PE: ["Recife", "Caruaru", "Petrolina", "Olinda", "Paulista", "Jaboatão dos Guararapes"],
  CE: ["Fortaleza", "Caucaia", "Juazeiro do Norte", "Maracanaú", "Sobral"],
  GO: ["Goiânia", "Aparecida de Goiânia", "Anápolis", "Rio Verde", "Luziânia"],
  DF: ["Brasília", "Taguatinga", "Ceilândia", "Samambaia", "Águas Claras"],
  AM: ["Manaus", "Parintins", "Itacoatiara"],
  PA: ["Belém", "Ananindeua", "Santarém", "Marabá"],
  MA: ["São Luís", "Imperatriz", "Timon", "Caxias"],
  MT: ["Cuiabá", "Várzea Grande", "Rondonópolis", "Sinop"],
  MS: ["Campo Grande", "Dourados", "Três Lagoas", "Corumbá"],
  ES: ["Vitória", "Vila Velha", "Cariacica", "Serra", "Cachoeiro de Itapemirim"],
  RN: ["Natal", "Mossoró", "Parnamirim", "Caicó"],
  PB: ["João Pessoa", "Campina Grande", "Santa Rita", "Patos"],
  AL: ["Maceió", "Arapiraca", "Rio Largo", "Palmeira dos Índios"],
  PI: ["Teresina", "Parnaíba", "Picos", "Floriano"],
  SE: ["Aracaju", "Nossa Senhora do Socorro", "Lagarto", "Itabaiana"],
  RO: ["Porto Velho", "Ji-Paraná", "Ariquemes", "Vilhena"],
  AC: ["Rio Branco", "Cruzeiro do Sul", "Sena Madureira"],
  AP: ["Macapá", "Santana", "Laranjal do Jari"],
  RR: ["Boa Vista", "Rorainópolis", "Caracaraí"],
  TO: ["Palmas", "Araguaína", "Gurupi", "Porto Nacional"],
};

const PREDEFINED_CATEGORIES = [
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
  fontSize: 13,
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

const pillStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 5,
  background: "#F5EDD6",
  color: "#8A6820",
  fontFamily: "DM Sans, sans-serif",
  fontSize: 12,
  fontWeight: 500,
  padding: "3px 8px 3px 10px",
  borderRadius: 4,
};

// ─── useClickOutside ──────────────────────────────────────────────────────────

function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return;
      handler();
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [ref, handler]);
}

// ─── GoldSelect ───────────────────────────────────────────────────────────────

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

// ─── StateMultiSelect ─────────────────────────────────────────────────────────

function StateMultiSelect({ selected, onChange }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  useClickOutside(ref, () => { setOpen(false); setSearch(""); });

  const filtered = BR_STATES_FULL.filter(
    (s) =>
      s.abbr.toLowerCase().includes(search.toLowerCase()) ||
      s.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (abbr) =>
    onChange(selected.includes(abbr) ? selected.filter((x) => x !== abbr) : [...selected, abbr]);

  const selectAll = (e) => { e.stopPropagation(); onChange(BR_STATES_FULL.map((s) => s.abbr)); };
  const clearAll  = (e) => { e.stopPropagation(); onChange([]); };
  const removeState = (abbr) => onChange(selected.filter((x) => x !== abbr));

  const triggerLabel =
    selected.length === 0
      ? t("sales.search_states_placeholder", "All Brazil")
      : t("sales.states_selected", { count: selected.length, defaultValue: `${selected.length} states selected` });

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {/* Trigger */}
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
        <span style={{ color: selected.length ? "#3A3838" : "#B0ADA8" }}>{triggerLabel}</span>
        <ChevronDown size={13} className="text-we-mid-gray" />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            zIndex: 50,
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 4,
            background: "#FFFFFF",
            border: "1px solid #D0C5B2",
            borderRadius: 8,
            boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            maxHeight: 300,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Search */}
          <div style={{ padding: "8px 12px", borderBottom: "1px solid #E8E5E0", flexShrink: 0 }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search states..."
              autoFocus
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                fontFamily: "DM Sans, sans-serif",
                fontSize: 13,
                color: "#3A3838",
                background: "transparent",
              }}
            />
          </div>
          {/* Select all / Clear all */}
          <div style={{ display: "flex", gap: 16, padding: "6px 12px", borderBottom: "1px solid #E8E5E0", flexShrink: 0 }}>
            <button
              type="button"
              onClick={selectAll}
              style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#C9A84C", background: "none", border: "none", cursor: "pointer", padding: 0 }}
            >
              {t("sales.select_all", "Select all")}
            </button>
            <button
              type="button"
              onClick={clearAll}
              style={{ fontFamily: "DM Sans, sans-serif", fontSize: 11, color: "#B0ADA8", background: "none", border: "none", cursor: "pointer", padding: 0 }}
            >
              {t("sales.clear_all", "Clear all")}
            </button>
          </div>
          {/* State list */}
          <div style={{ overflowY: "auto", flex: 1 }}>
            {filtered.map((s) => (
              <label
                key={s.abbr}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontFamily: "DM Sans, sans-serif",
                  fontSize: 13,
                  color: "#3A3838",
                }}
                className="hover:bg-[#F8F6F3]"
              >
                <input
                  type="checkbox"
                  className="accent-we-gold"
                  checked={selected.includes(s.abbr)}
                  onChange={() => toggle(s.abbr)}
                  style={{ flexShrink: 0 }}
                />
                <span style={{ fontWeight: 600, minWidth: 28 }}>{s.abbr}</span>
                <span style={{ color: "#6B6868" }}>— {s.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Selected pills */}
      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {selected.map((abbr) => {
            const stateObj = BR_STATES_FULL.find((s) => s.abbr === abbr);
            return (
              <span key={abbr} style={pillStyle}>
                <span style={{ fontWeight: 600 }}>{abbr}</span>
                {stateObj && ` — ${stateObj.name}`}
                <button
                  type="button"
                  onClick={() => removeState(abbr)}
                  style={{ lineHeight: 0, color: "#C9A84C", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                >
                  <X size={11} />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── CitySearchDropdown ───────────────────────────────────────────────────────

function CitySearchDropdown({ cities, onChange, selectedStates }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  useClickOutside(ref, () => { setOpen(false); setSearch(""); });

  // Selected states first, then the rest
  const stateOrder =
    selectedStates.length > 0
      ? [...selectedStates, ...BR_STATES_FULL.map((s) => s.abbr).filter((a) => !selectedStates.includes(a))]
      : BR_STATES_FULL.map((s) => s.abbr);

  const matchedGroups = stateOrder
    .filter((abbr) => CITIES_BY_STATE[abbr])
    .map((abbr) => {
      const stateName = BR_STATES_FULL.find((s) => s.abbr === abbr)?.name || abbr;
      const matchingCities = search
        ? CITIES_BY_STATE[abbr].filter((c) => c.toLowerCase().includes(search.toLowerCase()))
        : CITIES_BY_STATE[abbr];
      return { abbr, stateName, matchingCities };
    })
    .filter((g) => g.matchingCities.length > 0);

  const addCity = (city) => {
    if (!cities.includes(city)) onChange([...cities, city]);
    setSearch("");
  };

  const removeCity = (city) => onChange(cities.filter((c) => c !== city));

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && search.trim()) {
      e.preventDefault();
      addCity(search.trim());
    }
  };

  // Check if custom entry option should show
  const exactMatch = matchedGroups.some((g) => g.matchingCities.some((c) => c.toLowerCase() === search.trim().toLowerCase()));
  const showCustom = search.trim().length > 0 && !exactMatch;

  const triggerLabel =
    cities.length === 0
      ? t("sales.search_cities_placeholder", "Optional — refine by city")
      : t("sales.cities_selected", { count: cities.length, defaultValue: `${cities.length} cities selected` });

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {/* Trigger */}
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
        <span style={{ color: cities.length ? "#3A3838" : "#B0ADA8" }}>{triggerLabel}</span>
        <ChevronDown size={13} className="text-we-mid-gray" />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            zIndex: 50,
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 4,
            background: "#FFFFFF",
            border: "1px solid #D0C5B2",
            borderRadius: 8,
            boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            maxHeight: 340,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Search input */}
          <div style={{ padding: "8px 12px", borderBottom: "1px solid #E8E5E0", flexShrink: 0 }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("sales.search_cities_hint", "Select states or type any city")}
              autoFocus
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                fontFamily: "DM Sans, sans-serif",
                fontSize: 13,
                color: "#3A3838",
                background: "transparent",
              }}
            />
          </div>

          {/* List */}
          <div style={{ overflowY: "auto", flex: 1 }}>
            {/* Add custom city */}
            {showCustom && (
              <div
                onClick={() => addCity(search.trim())}
                style={{
                  padding: "10px 12px",
                  fontFamily: "DM Sans, sans-serif",
                  fontSize: 13,
                  color: "#C9A84C",
                  cursor: "pointer",
                  borderBottom: "1px solid #E8E5E0",
                }}
                className="hover:bg-[#F8F6F3]"
              >
                {t("sales.custom_city", { city: search.trim(), defaultValue: `Add "${search.trim()}"` })}
              </div>
            )}

            {matchedGroups.map(({ abbr, stateName, matchingCities }) => (
              <div key={abbr}>
                <div
                  style={{
                    fontFamily: "DM Sans, sans-serif",
                    fontSize: 10,
                    fontWeight: 500,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "#B0ADA8",
                    padding: "8px 12px 3px",
                  }}
                >
                  {abbr} — {stateName}
                </div>
                {matchingCities.map((city) => {
                  const isSelected = cities.includes(city);
                  return (
                    <div
                      key={city}
                      onClick={() => (isSelected ? removeCity(city) : addCity(city))}
                      style={{
                        padding: "7px 16px",
                        fontFamily: "DM Sans, sans-serif",
                        fontSize: 13,
                        color: isSelected ? "#C9A84C" : "#3A3838",
                        fontWeight: isSelected ? 500 : 400,
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                      className="hover:bg-[#F8F6F3]"
                    >
                      {city}
                      {isSelected && <X size={11} color="#C9A84C" />}
                    </div>
                  );
                })}
              </div>
            ))}

            {matchedGroups.length === 0 && !showCustom && (
              <div style={{ fontFamily: "DM Sans, sans-serif", fontSize: 13, color: "#B0ADA8", padding: "14px 16px" }}>
                {t("sales.search_cities_hint", "Select states or type any city")}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected pills */}
      {cities.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {cities.map((city) => (
            <span key={city} style={pillStyle}>
              {city}
              <button
                type="button"
                onClick={() => removeCity(city)}
                style={{ lineHeight: 0, color: "#C9A84C", background: "none", border: "none", cursor: "pointer", padding: 0 }}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LeadGeneration({ onImport }) {
  const { t } = useTranslation();

  const [country, setCountry]           = useState("BR");
  const [states, setStates]             = useState([]);
  const [cities, setCities]             = useState([]);
  const [categories, setCategories]     = useState([]);
  const [customCatInput, setCustomCatInput] = useState("");
  const [minRating, setMinRating]       = useState(0);

  const [loading, setLoading] = useState(false);
  const [leads, setLeads]     = useState(null);
  const [error, setError]     = useState("");

  // Always enabled as long as at least one category is selected
  const canSearch = categories.length > 0 && !loading;

  const toggleCategory = (cat) =>
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );

  const addCustomCategory = () => {
    const trimmed = customCatInput.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
    }
    setCustomCatInput("");
  };

  const combinationCount = cities.length > 0
    ? cities.length * categories.length
    : (states.length > 0 ? states.length * categories.length : categories.length);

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
          categories,
          min_rating: minRating,
        }),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        setError(data.reason || data.message || t("sales.api_connection_error"));
        return;
      }

      const data = await resp.json();

      if (data.status === "error") {
        setError(data.reason || data.message || t("sales.api_connection_error"));
      } else {
        setLeads(data.leads || []);
      }
    } catch {
      setError(t("sales.api_connection_error"));
    } finally {
      setLoading(false);
    }
  };

  const customCategories = categories.filter((c) => !PREDEFINED_CATEGORIES.includes(c));

  return (
    <div className="space-y-8">
      {/* ── Search form ── */}
      <div className="bg-we-pure-white rounded-md p-8 max-w-2xl" style={{ border: "1px solid #E8E5E0" }}>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-6">
          Parâmetros de busca
        </p>

        <div className="space-y-5">

          {/* 1. Country */}
          <div>
            <label style={labelStyle}>{t("sales.search_country", "Country")}</label>
            <GoldSelect value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </GoldSelect>
          </div>

          {/* 2. States */}
          <div>
            <label style={labelStyle}>{t("sales.search_states", "States")}</label>
            <StateMultiSelect selected={states} onChange={setStates} />
          </div>

          {/* 3. Cities */}
          <div>
            <label style={labelStyle}>{t("sales.search_cities", "Cities")}</label>
            <CitySearchDropdown cities={cities} onChange={setCities} selectedStates={states} />
          </div>

          {/* 4. Business Category */}
          <div>
            <label style={labelStyle}>{t("sales.search_category", "Business Category")}</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {/* Pre-defined category pills */}
              {PREDEFINED_CATEGORIES.map((cat) => {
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
                      border: active ? "none" : "1px solid #D0C5B2",
                      background: active ? "#111110" : "#FFFFFF",
                      color: active ? "#FFFFFF" : "#6B6868",
                      cursor: "pointer",
                      transition: "all 150ms",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
              {/* Custom category pills */}
              {customCategories.map((cat) => (
                <span
                  key={cat}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontFamily: "DM Sans, sans-serif",
                    fontSize: 12,
                    fontWeight: 500,
                    letterSpacing: "0.04em",
                    padding: "6px 8px 6px 14px",
                    borderRadius: 999,
                    background: "#111110",
                    color: "#FFFFFF",
                  }}
                >
                  {cat}
                  <button
                    type="button"
                    onClick={() => setCategories((prev) => prev.filter((c) => c !== cat))}
                    style={{ lineHeight: 0, color: "rgba(255,255,255,0.6)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>

            {/* Custom category input */}
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <input
                type="text"
                value={customCatInput}
                onChange={(e) => setCustomCatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomCategory(); } }}
                placeholder={t("sales.category_custom_placeholder", "Add custom category...")}
                style={{
                  ...inputBase,
                  border: "1px solid #D0C5B2",
                  flex: 1,
                }}
                onFocus={(e) => (e.currentTarget.style.border = "1.5px solid #C9A84C")}
                onBlur={(e) => (e.currentTarget.style.border = "1px solid #D0C5B2")}
              />
              <button
                type="button"
                onClick={addCustomCategory}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 8,
                  border: "1px solid #D0C5B2",
                  background: "#FFFFFF",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  transition: "border 150ms",
                }}
              >
                <Plus size={16} color="#6B6868" />
              </button>
            </div>
            <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#B0ADA8", marginTop: 4 }}>
              {t("sales.category_custom_hint", "Press Enter to add")}
            </p>
          </div>

          {/* 5. Min Rating */}
          <div>
            <label style={labelStyle}>{t("sales.search_rating", "Min Rating")}</label>
            <div className="flex items-center flex-wrap gap-2 mt-1">
              {/* "All" option */}
              <button
                type="button"
                onClick={() => setMinRating(0)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: minRating === 0 ? "#111110" : "#FFFFFF",
                  color: minRating === 0 ? "#FFFFFF" : "#6B6868",
                  fontFamily: "DM Sans, sans-serif",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "all 150ms",
                  ...(minRating !== 0 && { border: "1px solid #D0C5B2" }),
                }}
              >
                {t("sales.rating_all", "All")}
              </button>

              {/* Star options */}
              {[1.0, 2.0, 3.0, 3.5, 4.0, 4.5, 5.0].map((r) => (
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
                    {r % 1 === 0 ? `${r.toFixed(0)}` : `${r}`}+
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Search button — always enabled when category selected */}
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
              {t("sales.searching_combinations", { count: combinationCount })}
            </>
          ) : leads !== null ? (
            <>
              <Search size={15} />
              {t("sales.leads_found", { count: leads.length, defaultValue: `${leads.length} leads found` })}
            </>
          ) : (
            <>
              <Search size={15} />
              {t("sales.search_button", "Search")}
            </>
          )}
        </button>

        {error && (
          <p style={{ fontFamily: "DM Sans", fontSize: 12, color: "#8A3030", marginTop: 10, textAlign: "center" }}>
            {error}
          </p>
        )}
      </div>

      {/* ── Results ── */}
      {leads !== null && (
        <div className="space-y-3">
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">
            {states.length > 0
              ? states.join(", ")
              : t("sales.all_brazil", "All Brazil")}
            {cities.length > 0 && ` · ${cities.join(", ")}`}
            {` · ★ ${minRating.toFixed(1)}+`}
          </p>
          <LeadResults leads={leads} onImport={onImport} categories={categories} states={states} />
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
