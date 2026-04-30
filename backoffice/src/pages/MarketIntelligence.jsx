import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { TrendingUp, Plus, X, Bookmark } from "lucide-react";

const API = "http://localhost:5002/api";

// ─── Category styles ──────────────────────────────────────────────────────────

const CATEGORY_STYLE = {
  competitor:        { bg: "#FAECE7", color: "#712B13" },
  trend:             { bg: "#F5EDD6", color: "#8A6820" },
  market_data:       { bg: "#E6F1FB", color: "#0C447C" },
  regulatory:        { bg: "#EEEDFE", color: "#3C3489" },
  consumer_behavior: { bg: "#E1F5EE", color: "#085041" },
  innovation:        { bg: "#F0EDE8", color: "#444441" },
};

const URGENCY_STYLE = {
  high:   { bg: "#F5E8E8", color: "#8A3030" },
  medium: { bg: "#F5EDD6", color: "#8A6820" },
  low:    { bg: "#E8F5EE", color: "#4A9E6B" },
};

const THREAT_STYLE = {
  high:   { bg: "#F5E8E8", color: "#8A3030" },
  medium: { bg: "#F5EDD6", color: "#8A6820" },
  low:    { bg: "#E8F5EE", color: "#4A9E6B" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Pill({ label, bg = "#F0EDE8", color = "#444441" }) {
  return (
    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 10, fontWeight: 600, letterSpacing: "0.05em", background: bg, color, textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

function RelevanceScore({ score }) {
  const filled = Math.round((score || 5) / 2);
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: i <= filled ? "#C9A84C" : "#E8E5E0" }} />
      ))}
    </div>
  );
}

function timeAgo(isoString) {
  if (!isoString) return "";
  const diff = Math.floor((Date.now() - new Date(isoString)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ─── Article card ─────────────────────────────────────────────────────────────

function ArticleCard({ article, onBookmark }) {
  const { t } = useTranslation();
  const cs = CATEGORY_STYLE[article.category] ?? CATEGORY_STYLE.market_data;
  const catLabel = t(`mi.category_${article.category}`, { defaultValue: article.category?.replace("_", " ") });

  return (
    <div
      style={{
        background: "#FFFFFF",
        border: article.is_highlighted ? "2px solid #C9A84C" : "1px solid #E8E5E0",
        borderRadius: 8,
        padding: "16px 20px",
        marginBottom: 12,
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = "#F8F6F3"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "#FFFFFF"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Pill label={catLabel} bg={cs.bg} color={cs.color} />
          {article.country && <Pill label={article.country} />}
          {article.segment && <Pill label={article.segment?.replace("_", " ")} bg="#F0EDE8" color="#6B6868" />}
        </div>
        <span style={{ fontSize: 11, color: "#B0ADA8", whiteSpace: "nowrap", marginLeft: 8 }}>
          {article.published_date_display || article.published_date}
        </span>
      </div>

      <h3 style={{ fontSize: 14, fontWeight: 500, color: "#111110", marginBottom: 6, lineHeight: 1.4 }}>
        {article.headline}
      </h3>

      <p style={{ fontSize: 12, color: "#6B6868", lineHeight: 1.6, marginBottom: 8 }}>
        {article.summary}
      </p>

      {article.relevance && (
        <p style={{ fontSize: 11, color: "#C9A84C", fontStyle: "italic", marginBottom: 8 }}>
          → {article.relevance}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <a
          href={article.source_url}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: 11, color: "#B0ADA8", textDecoration: "none" }}
          onMouseEnter={(e) => { e.currentTarget.style.textDecoration = "underline"; }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = "none"; }}
        >
          {article.source_name} ↗
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <RelevanceScore score={article.relevance_score} />
          <button
            onClick={() => onBookmark(article.id, !article.bookmarked)}
            title={article.bookmarked ? t("mi.bookmarked") : t("mi.bookmark")}
            style={{ background: "none", border: "none", cursor: "pointer", color: article.bookmarked ? "#C9A84C" : "#B0ADA8", fontSize: 18, lineHeight: 1, padding: 0 }}
          >
            {article.bookmarked ? "★" : "☆"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Highlighted section ──────────────────────────────────────────────────────

function HighlightedSection({ items }) {
  const { t } = useTranslation();
  if (!items?.length) return null;

  return (
    <div style={{ background: "#F5EDD6", borderRadius: 8, padding: "20px 24px", borderLeft: "4px solid #C9A84C", marginBottom: 24 }}>
      <p className="font-sans text-2xs uppercase tracking-widest mb-4" style={{ color: "#8A6820" }}>
        ⭐ {t("mi.highlighted")}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: 16 }}>
        {items.slice(0, 3).map((item, i) => (
          <div key={i} style={{ background: "#FFFBF2", borderRadius: 6, padding: "12px 16px", border: "1px solid #E8D5A0" }}>
            <p style={{ fontSize: 13, fontWeight: 500, color: "#111110", marginBottom: 6, lineHeight: 1.4 }}>{item.headline}</p>
            {item.relevance && <p style={{ fontSize: 11, color: "#8A6820", fontStyle: "italic", marginBottom: 8 }}>{item.relevance}</p>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              {item.source_name && (
                <a href={item.source_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 10, color: "#B0ADA8", textDecoration: "none" }}>
                  {item.source_name} ↗
                </a>
              )}
              <span style={{ fontSize: 10, color: "#B0ADA8" }}>{item.published_date_display || item.published_date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Trends section ───────────────────────────────────────────────────────────

function TrendsSection({ trends }) {
  const { t } = useTranslation();
  if (!trends?.length) return <p className="font-sans text-sm text-we-gray py-6 text-center">{t("mi.no_report_yet")}</p>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
      {trends.map((trend, i) => {
        const us = URGENCY_STYLE[trend.urgency] ?? URGENCY_STYLE.medium;
        const urgencyLabel = t(`mi.urgency_${trend.urgency}`, { defaultValue: trend.urgency });
        return (
          <div key={i} style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "20px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
              <p style={{ fontSize: 14, fontWeight: 500, color: "#111110" }}>{trend.trend}</p>
              <Pill label={urgencyLabel} bg={us.bg} color={us.color} />
            </div>
            <p style={{ fontSize: 12, color: "#6B6868", lineHeight: 1.6, marginBottom: 8 }}>{trend.description}</p>
            {trend.evidence && (
              <p style={{ fontSize: 11, color: "#8A8A8A", lineHeight: 1.5, marginBottom: 8 }}>
                <span style={{ fontWeight: 500 }}>Evidence:</span> {trend.evidence}
              </p>
            )}
            {trend.impact_for_waterever && (
              <p style={{ fontSize: 11, color: "#C9A84C", fontStyle: "italic" }}>→ {trend.impact_for_waterever}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Competitor activity table ────────────────────────────────────────────────

function CompetitorTable({ activity }) {
  const { t } = useTranslation();
  if (!activity?.length) return <p className="font-sans text-sm text-we-gray py-6 text-center">{t("mi.no_report_yet")}</p>;

  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#F8F6F3" }}>
            {["Competitor", "Activity", "Date", t("mi.threat_level"), "Source", t("mi.recommended_response")].map((h) => (
              <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, fontWeight: 600, color: "#8A8A8A", textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: "1px solid #E8E5E0" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {activity.map((row, i) => {
            const ts = THREAT_STYLE[row.threat_level] ?? THREAT_STYLE.medium;
            const threatLabel = t(`mi.urgency_${row.threat_level}`, { defaultValue: row.threat_level });
            return (
              <tr key={i} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 500, color: "#111110" }}>{row.competitor}</td>
                <td style={{ padding: "12px 16px", fontSize: 12, color: "#6B6868", maxWidth: 240 }}>{row.activity}</td>
                <td style={{ padding: "12px 16px", fontSize: 11, color: "#B0ADA8", whiteSpace: "nowrap" }}>{row.date}</td>
                <td style={{ padding: "12px 16px" }}>
                  <Pill label={threatLabel} bg={ts.bg} color={ts.color} />
                </td>
                <td style={{ padding: "12px 16px" }}>
                  {row.source_url ? (
                    <a href={row.source_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: "#B0ADA8" }}>↗</a>
                  ) : "—"}
                </td>
                <td style={{ padding: "12px 16px", fontSize: 11, color: "#6B6868", maxWidth: 200 }}>{row.recommended_response}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Search history ───────────────────────────────────────────────────────────

function SearchHistory({ history }) {
  const { t } = useTranslation();
  if (!history?.length) return null;

  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#F8F6F3" }}>
            {["Date", "Segments", "Countries", t("mi.articles_found"), t("mi.trends_found")].map((h) => (
              <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: 10, fontWeight: 600, color: "#8A8A8A", textTransform: "uppercase", letterSpacing: "0.08em", borderBottom: "1px solid #E8E5E0" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {history.map((run, i) => (
            <tr key={i} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
              <td style={{ padding: "10px 16px", fontSize: 11, color: "#8A8A8A", whiteSpace: "nowrap" }}>
                {run.run_at?.replace("T", " ").slice(0, 16)}
              </td>
              <td style={{ padding: "10px 16px", fontSize: 12, color: "#6B6868" }}>{(run.segments || []).join(", ")}</td>
              <td style={{ padding: "10px 16px", fontSize: 12, color: "#6B6868" }}>{(run.countries || []).join(", ")}</td>
              <td style={{ padding: "10px 16px", fontSize: 13, fontFamily: "DM Mono, monospace", color: "#111110" }}>{run.articles_found ?? 0}</td>
              <td style={{ padding: "10px 16px", fontSize: 13, fontFamily: "DM Mono, monospace", color: "#111110" }}>{run.trends_found ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Search panel ─────────────────────────────────────────────────────────────

function SearchPanel({ config, selectedSegments, setSelectedSegments, selectedCountries, setSelectedCountries, customCountries, setCustomCountries, maxArticles, setMaxArticles, timeframe, setTimeframe, running, onRun, lastRunAt }) {
  const { t } = useTranslation();
  const [customSegment, setCustomSegment] = useState("");
  const [customCountry, setCustomCountry] = useState("");
  const [newCompetitor, setNewCompetitor] = useState("");
  const [countrySearch, setCountrySearch] = useState("");
  const [segments, setSegments] = useState(config?.segments ?? []);

  const TIMEFRAMES = [
    { value: '24h', label: t('mi.timeframe_24h') },
    { value: '7d',  label: t('mi.timeframe_7d') },
    { value: '30d', label: t('mi.timeframe_30d') },
    { value: '90d', label: t('mi.timeframe_90d') },
    { value: '1y',  label: t('mi.timeframe_1y') },
  ];

  const addCustomSegment = async () => {
    if (!customSegment.trim()) return;
    try {
      const res = await fetch(`${API}/market-intelligence/config/segments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: customSegment, keywords: [customSegment.toLowerCase()] }),
      });
      const data = await res.json();
      if (data.status === "ok") {
        setSegments((prev) => [...prev, data.segment]);
        setSelectedSegments((prev) => [...prev, data.segment.id]);
        setCustomSegment("");
      }
    } catch { /* keep */ }
  };

  const addCustomCountry = () => {
    if (!customCountry.trim()) return;
    setCustomCountries((prev) => [...prev, customCountry.trim()]);
    setCustomCountry("");
  };

  const addCompetitor = async () => {
    if (!newCompetitor.trim()) return;
    try {
      await fetch(`${API}/market-intelligence/config/competitors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCompetitor }),
      });
      setNewCompetitor("");
    } catch { /* keep */ }
  };

  const filteredCountries = (config?.countries ?? []).filter(
    (c) => !countrySearch || c.label.toLowerCase().includes(countrySearch.toLowerCase()) || c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const toggleSegment = (id) => setSelectedSegments((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
  const toggleCountry = (code) => setSelectedCountries((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]);

  const panelStyle = { background: "#FFFFFF", border: "1px solid #D0C5B2", borderRadius: 8, padding: "20px", position: "sticky", top: 24 };

  return (
    <div style={panelStyle}>
      <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("mi.segments_monitored")}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
        {segments.map((seg) => (
          <label key={seg.id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={selectedSegments.includes(seg.id)}
              onChange={() => toggleSegment(seg.id)}
              style={{ accentColor: "#C9A84C" }}
            />
            <span style={{ fontSize: 12, color: "#3A3838" }}>{seg.label}</span>
            {seg.custom && <span style={{ fontSize: 9, color: "#B0ADA8" }}>custom</span>}
          </label>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        <input
          value={customSegment}
          onChange={(e) => setCustomSegment(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCustomSegment()}
          placeholder={t("mi.add_custom_segment")}
          style={{ flex: 1, height: 32, border: "1px solid #D0C5B2", borderRadius: 4, padding: "0 8px", fontSize: 11, fontFamily: "inherit", outline: "none" }}
        />
        <button onClick={addCustomSegment} style={{ width: 32, height: 32, background: "#F0EDE8", border: "1px solid #D0C5B2", borderRadius: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Plus size={12} />
        </button>
      </div>

      <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{t("mi.countries_monitored")}</p>
      <input
        value={countrySearch}
        onChange={(e) => setCountrySearch(e.target.value)}
        placeholder="Search countries..."
        style={{ width: "100%", height: 32, border: "1px solid #D0C5B2", borderRadius: 4, padding: "0 8px", fontSize: 11, fontFamily: "inherit", outline: "none", marginBottom: 8, boxSizing: "border-box" }}
      />
      <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 }}>
        {filteredCountries.map((c) => (
          <label key={c.code} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={selectedCountries.includes(c.code)} onChange={() => toggleCountry(c.code)} style={{ accentColor: "#C9A84C" }} />
            <span style={{ fontSize: 12, color: "#3A3838" }}>{c.label}</span>
            <span style={{ fontSize: 9, color: "#B0ADA8", fontFamily: "DM Mono, monospace" }}>{c.code}</span>
          </label>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 4 }}>
        <input
          value={customCountry}
          onChange={(e) => setCustomCountry(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCustomCountry()}
          placeholder={t("mi.add_custom_country")}
          style={{ flex: 1, height: 32, border: "1px solid #D0C5B2", borderRadius: 4, padding: "0 8px", fontSize: 11, fontFamily: "inherit", outline: "none" }}
        />
        <button onClick={addCustomCountry} style={{ width: 32, height: 32, background: "#F0EDE8", border: "1px solid #D0C5B2", borderRadius: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Plus size={12} />
        </button>
      </div>

      {customCountries.map((cc) => (
        <div key={cc} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
          <span style={{ fontSize: 11, color: "#6B6868" }}>{cc}</span>
          <button onClick={() => setCustomCountries((prev) => prev.filter((c) => c !== cc))} style={{ background: "none", border: "none", cursor: "pointer", color: "#B0ADA8", padding: 0 }}>
            <X size={10} />
          </button>
        </div>
      ))}

      <div style={{ margin: "20px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("mi.max_articles")}</p>
          <span style={{ fontSize: 12, fontFamily: "DM Mono, monospace", color: "#3A3838" }}>{maxArticles}</span>
        </div>
        <input
          type="range"
          min={10}
          max={30}
          value={maxArticles}
          onChange={(e) => setMaxArticles(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#C9A84C" }}
        />
      </div>

      <div style={{ margin: "16px 0" }}>
        <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-2">{t("mi.add_competitor")}</p>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            value={newCompetitor}
            onChange={(e) => setNewCompetitor(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCompetitor()}
            placeholder="Competitor name..."
            style={{ flex: 1, height: 32, border: "1px solid #D0C5B2", borderRadius: 4, padding: "0 8px", fontSize: 11, fontFamily: "inherit", outline: "none" }}
          />
          <button onClick={addCompetitor} style={{ width: 32, height: 32, background: "#F0EDE8", border: "1px solid #D0C5B2", borderRadius: 4, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Plus size={12} />
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#B0ADA8', marginBottom: '8px', fontWeight: 500 }}>
          {t('mi.timeframe')}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {TIMEFRAMES.map(tf => (
            <button
              key={tf.value}
              onClick={() => setTimeframe(tf.value)}
              style={{
                padding: '4px 12px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: timeframe === tf.value ? '#111110' : '#D0C5B2',
                background: timeframe === tf.value ? '#111110' : 'white',
                color: timeframe === tf.value ? 'white' : '#6B6868',
                fontSize: '12px',
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              {tf.label}
            </button>
          ))}
        </div>
        {timeframe === '24h' && (
          <div style={{
            marginTop: '8px',
            padding: '8px 10px',
            background: '#FFF8E7',
            border: '1px solid #F0D080',
            borderRadius: '4px',
            fontSize: '11px',
            color: '#7A6020',
            lineHeight: '1.4'
          }}>
            ⚠️ {t('mi.timeframe_24h_warning')}
          </div>
        )}
      </div>

      <button
        onClick={onRun}
        disabled={running || selectedSegments.length === 0 || selectedCountries.length === 0}
        style={{
          width: "100%",
          height: 44,
          background: running || selectedSegments.length === 0 ? "#E8E5E0" : "#C9A84C",
          color: running || selectedSegments.length === 0 ? "#B0ADA8" : "#111110",
          border: "none",
          borderRadius: 4,
          cursor: running ? "not-allowed" : "pointer",
          fontFamily: "DM Sans, sans-serif",
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        {running ? "Running..." : t("mi.run_analysis")}
      </button>

      {lastRunAt && (
        <p style={{ fontSize: 10, color: "#B0ADA8", textAlign: "center" }}>
          {t("mi.last_run")}: {timeAgo(lastRunAt)}
        </p>
      )}
    </div>
  );
}

// ─── MI Report tab ────────────────────────────────────────────────────────────

const PRIORITY_STYLE = {
  high:   { bg: "#F5E8E8", color: "#8A3030" },
  medium: { bg: "#F5EDD6", color: "#8A6820" },
  low:    { bg: "#E8F5EE", color: "#4A9E6B" },
};

const WORD_WEIGHT_COLOR = {
  high:   { bg: "#C9A84C", color: "#111110" },
  medium: { bg: "#3A3838", color: "#FFFFFF" },
  low:    { bg: "#E8E5E0", color: "#6B6868" },
};

function MIReportTab({ reportData, generatingReport, onGenerate }) {
  if (generatingReport) {
    return (
      <div style={{ textAlign: "center", padding: "64px 0", color: "#B0ADA8" }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
        <p style={{ fontSize: 15, color: "#111110", marginBottom: 4 }}>Gerando relatório...</p>
        <p style={{ fontSize: 13 }}>Analisando artigos com Claude</p>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0", color: "#B0ADA8" }}>
        <p style={{ fontSize: 15, color: "#6B6868", maxWidth: 360, margin: "0 auto 24px" }}>
          Nenhum relatório gerado ainda. Rode uma busca de artigos primeiro, depois clique em Gerar Relatório.
        </p>
        <button
          onClick={onGenerate}
          style={{ padding: "10px 24px", background: "#C9A84C", color: "#111110", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}
        >
          Gerar Relatório
        </button>
      </div>
    );
  }

  const { topic_summary = [], bag_of_words = [], trends = [], action_recommendations = [], content_inspiration, articles_analyzed, run_at } = reportData;

  return (
    <div>
      {/* Report header */}
      <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "16px 20px", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p style={{ fontSize: 12, color: "#8A8A8A", marginBottom: 2 }}>
            <span style={{ fontFamily: "DM Mono, monospace", fontWeight: 600, color: "#111110" }}>{articles_analyzed}</span> artigos analisados · {timeAgo(run_at)}
          </p>
        </div>
        <button
          onClick={onGenerate}
          style={{ padding: "8px 18px", background: "#F0EDE8", color: "#3A3838", border: "1px solid #D0C5B2", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer" }}
        >
          Regenerar
        </button>
      </div>

      {/* Content inspiration brief */}
      {content_inspiration && (
        <div style={{ background: "#FFFBF2", border: "2px solid #C9A84C", borderRadius: 8, padding: "16px 20px", marginBottom: 24 }}>
          <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8A6820", marginBottom: 8 }}>
            Brief para agentes de conteúdo
          </p>
          <p style={{ fontSize: 13, color: "#3A3838", lineHeight: 1.7, fontStyle: "italic" }}>"{content_inspiration}"</p>
        </div>
      )}

      {/* Topic summary */}
      {topic_summary.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8A8A8A", marginBottom: 12 }}>Principais Temas</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            {topic_summary.map((topic, i) => (
              <div key={i} style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "16px 18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "#111110", lineHeight: 1.4, flex: 1 }}>{topic.topic}</p>
                  <span style={{ fontSize: 10, fontFamily: "DM Mono, monospace", background: "#F0EDE8", color: "#6B6868", padding: "2px 7px", borderRadius: 4, marginLeft: 8, whiteSpace: "nowrap" }}>
                    {topic.article_count} artigos
                  </span>
                </div>
                <p style={{ fontSize: 12, color: "#6B6868", lineHeight: 1.6, marginBottom: 8 }}>{topic.description}</p>
                {topic.relevance_for_waterever && (
                  <p style={{ fontSize: 11, color: "#C9A84C", fontStyle: "italic" }}>→ {topic.relevance_for_waterever}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bag of words */}
      {bag_of_words.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8A8A8A", marginBottom: 12 }}>Bag of Words</p>
          <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "20px", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {bag_of_words.map((w, i) => {
              const ws = WORD_WEIGHT_COLOR[w.weight] ?? WORD_WEIGHT_COLOR.low;
              const fontSize = w.weight === "high" ? 15 : w.weight === "medium" ? 13 : 11;
              return (
                <span key={i} style={{ padding: "4px 10px", borderRadius: 4, background: ws.bg, color: ws.color, fontSize, fontWeight: 500, fontFamily: "DM Mono, monospace" }}>
                  {w.word}
                  <span style={{ fontSize: 9, opacity: 0.7, marginLeft: 4 }}>{w.count}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Trends with content angle */}
      {trends.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8A8A8A", marginBottom: 12 }}>Tendências</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            {trends.map((trend, i) => {
              const us = URGENCY_STYLE[trend.urgency] ?? URGENCY_STYLE.medium;
              return (
                <div key={i} style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "16px 18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "#111110" }}>{trend.trend}</p>
                    <Pill label={trend.urgency} bg={us.bg} color={us.color} />
                  </div>
                  <p style={{ fontSize: 12, color: "#6B6868", lineHeight: 1.6, marginBottom: 8 }}>{trend.description}</p>
                  {trend.content_angle && (
                    <div style={{ background: "#F8F6F3", borderRadius: 4, padding: "8px 10px", borderLeft: "3px solid #C9A84C" }}>
                      <p style={{ fontSize: 10, fontWeight: 600, color: "#8A6820", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.06em" }}>Ângulo de conteúdo</p>
                      <p style={{ fontSize: 11, color: "#3A3838", lineHeight: 1.5 }}>{trend.content_angle}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action recommendations */}
      {action_recommendations.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8A8A8A", marginBottom: 12 }}>Recomendações de Ação</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {action_recommendations.map((rec, i) => {
              const ps = PRIORITY_STYLE[rec.priority] ?? PRIORITY_STYLE.medium;
              return (
                <div key={i} style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "14px 18px", display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <div style={{ paddingTop: 2 }}>
                    <Pill label={rec.priority} bg={ps.bg} color={ps.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "#111110", marginBottom: 4 }}>{rec.action}</p>
                    <p style={{ fontSize: 12, color: "#6B6868", lineHeight: 1.5, marginBottom: 6 }}>{rec.rationale}</p>
                    {rec.applicable_to?.length > 0 && (
                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                        {rec.applicable_to.map((tag) => (
                          <span key={tag} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 3, background: "#EEF2FF", color: "#3C3489", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const FEED_TABS = ["all", "trend", "competitor", "market_data", "consumer_behavior", "innovation"];

export default function MarketIntelligence() {
  const { t } = useTranslation();
  const { tab: viewTab = "articles" } = useParams();
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [miReport, setMiReport] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Search params
  const [selectedSegments, setSelectedSegments] = useState(["functional_beverages"]);
  const [selectedCountries, setSelectedCountries] = useState(["BR", "US"]);
  const [customCountries, setCustomCountries] = useState([]);
  const [maxArticles, setMaxArticles] = useState(20);
  const [timeframe, setTimeframe] = useState('7d');

  const TIMEFRAMES = [
    { value: '24h', label: t('mi.timeframe_24h') },
    { value: '7d',  label: t('mi.timeframe_7d') },
    { value: '30d', label: t('mi.timeframe_30d') },
    { value: '90d', label: t('mi.timeframe_90d') },
    { value: '1y',  label: t('mi.timeframe_1y') },
  ];

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch(`${API}/market-intelligence/config`);
      const data = await res.json();
      if (data.config) setConfig(data.config);
    } catch { /* keep */ }
  }, []);

  const loadLatest = useCallback(async () => {
    try {
      const res = await fetch(`${API}/market-intelligence/latest`);
      const data = await res.json();
      if (data.data) setReport(data.data);
    } catch { /* keep */ }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch(`${API}/market-intelligence/history`);
      const data = await res.json();
      setHistory(data.history ?? []);
    } catch { /* keep */ }
  }, []);

  const loadMiReport = useCallback(async () => {
    try {
      const res = await fetch(`${API}/market-intelligence/report`);
      const data = await res.json();
      if (data.data) setMiReport(data.data);
    } catch { /* keep */ }
  }, []);

  const generateMiReport = async () => {
    setGeneratingReport(true);
    navigate("/market-intelligence/report");
    try {
      const res = await fetch(`${API}/market-intelligence/generate-report`, { method: "POST" });
      const data = await res.json();
      if (data.status === "ok") {
        setMiReport(data.result);
        showToast(`Relatório gerado: ${data.result.articles_analyzed} artigos analisados`);
      } else {
        showToast(data.reason ?? "Erro ao gerar relatório");
      }
    } catch {
      showToast("Erro ao gerar relatório — verifique o servidor Flask");
    } finally {
      setGeneratingReport(false);
    }
  };

  useEffect(() => {
    loadConfig();
    loadLatest();
    loadHistory();
    loadMiReport();
  }, [loadConfig, loadLatest, loadHistory, loadMiReport]);

  const runAnalysis = async () => {
    setRunning(true);
    try {
      const res = await fetch(`${API}/market-intelligence/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segments: selectedSegments,
          countries: selectedCountries,
          custom_countries: customCountries,
          max_articles: maxArticles,
          timeframe: timeframe,
        }),
      });
      const data = await res.json();
      if (data.status === "ok") {
        setReport(data.result);
        setActiveTab("all");
        await loadHistory();
        showToast(`Found ${data.result.articles?.length ?? 0} articles`);
      } else {
        showToast(data.reason ?? "Search failed");
      }
    } catch {
      showToast("Search failed — check Flask server");
    } finally {
      setRunning(false);
    }
  };

  const handleBookmark = async (articleId, bookmarked) => {
    try {
      await fetch(`${API}/market-intelligence/articles/${articleId}/bookmark`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookmarked }),
      });
      setReport((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          articles: prev.articles.map((a) => a.id === articleId ? { ...a, bookmarked } : a),
        };
      });
    } catch { /* keep */ }
  };

  const articles = report?.articles ?? [];
  const filteredArticles = activeTab === "all" ? articles : articles.filter((a) => a.category === activeTab);

  const tabLabel = (tab) => {
    if (tab === "all") return `All (${articles.length})`;
    const cs = CATEGORY_STYLE[tab];
    const label = t(`mi.category_${tab}`, { defaultValue: tab.replace("_", " ") });
    const count = articles.filter((a) => a.category === tab).length;
    return `${label} (${count})`;
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F8F6F3" }}>
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0", borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
          <TrendingUp size={24} style={{ color: "#C9A84C" }} />
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t("mi.market_intelligence")}</h1>
        </div>
        <p className="font-sans text-sm text-we-gray tracking-wide">Tendências e análise competitiva — global</p>
      </div>

      {/* Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 24, alignItems: "start" }}>

        {/* Left — Search panel */}
        {config && (
          <SearchPanel
            config={config}
            selectedSegments={selectedSegments}
            setSelectedSegments={setSelectedSegments}
            selectedCountries={selectedCountries}
            setSelectedCountries={setSelectedCountries}
            customCountries={customCountries}
            setCustomCountries={setCustomCountries}
            maxArticles={maxArticles}
            setMaxArticles={setMaxArticles}
            timeframe={timeframe}
            setTimeframe={setTimeframe}
            running={running}
            onRun={runAnalysis}
            lastRunAt={report?.run_at}
          />
        )}

        {/* Right — Results */}
        <div>
          {/* View tabs */}
          <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #E8E5E0", marginBottom: 20 }}>
            {[
              { id: "articles", label: `Artigos${report ? ` (${articles.length})` : ""}` },
              { id: "trends", label: `Tendências${report ? ` (${report.trends?.length ?? 0})` : ""}` },
              { id: "competitors", label: "Competidores" },
              { id: "report", label: miReport ? "Relatório ✓" : "Relatório" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigate(`/market-intelligence/${tab.id}`)}
                style={{
                  padding: "8px 16px",
                  fontSize: 12,
                  fontFamily: "DM Sans, sans-serif",
                  background: "none",
                  border: "none",
                  borderBottom: viewTab === tab.id ? "2px solid #C9A84C" : "2px solid transparent",
                  color: viewTab === tab.id ? "#111110" : "#8A8A8A",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Relatório tab */}
          {viewTab === "report" && (
            <MIReportTab
              reportData={miReport}
              generatingReport={generatingReport}
              onGenerate={generateMiReport}
            />
          )}

          {/* Articles tab */}
          {viewTab === "articles" && (
            <>
              {running && (
                <div style={{ textAlign: "center", padding: "64px 0", color: "#B0ADA8" }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
                  <p style={{ fontSize: 16, fontWeight: 500, color: "#111110", marginBottom: 4 }}>{t("mi.searching_web")}</p>
                  <p style={{ fontSize: 13 }}>This may take 30–60 seconds</p>
                </div>
              )}

              {!running && !report && (
                <div style={{ textAlign: "center", padding: "80px 0", color: "#B0ADA8" }}>
                  <TrendingUp size={40} style={{ color: "#D0C5B2", margin: "0 auto 16px" }} />
                  <p style={{ fontSize: 15, color: "#6B6868", maxWidth: 340, margin: "0 auto" }}>{t("mi.no_report_yet")}</p>
                </div>
              )}

              {!running && report && (
                <div>
                  <div style={{ background: "#FFFFFF", border: "1px solid #E8E5E0", borderRadius: 8, padding: "20px 24px", marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {(report.segments ?? []).map((s) => <Pill key={s} label={s} bg="#F0EDE8" color="#444441" />)}
                        {(report.countries ?? []).map((c) => <Pill key={c} label={c} bg="#E6F1FB" color="#0C447C" />)}
                      </div>
                      <span style={{ fontSize: 11, color: "#B0ADA8", whiteSpace: "nowrap" }}>{timeAgo(report.run_at)}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#B0ADA8', marginBottom: 8 }}>
                      {report.params?.segments?.join(' · ')} · {report.params?.countries?.join(', ')} · {TIMEFRAMES.find(tf => tf.value === report.params?.timeframe)?.label}
                    </div>
                    <p style={{ fontSize: 14, color: "#3A3838", lineHeight: 1.6 }}>{report.summary ?? report.analysis?.summary}</p>
                    <div style={{ display: "flex", gap: 20, marginTop: 12 }}>
                      <span style={{ fontSize: 12, color: "#8A8A8A" }}>
                        <span style={{ fontFamily: "DM Mono, monospace", fontWeight: 600, color: "#111110" }}>{articles.length}</span> {t("mi.articles_found")}
                      </span>
                      <span style={{ fontSize: 12, color: "#8A8A8A" }}>
                        <span style={{ fontFamily: "DM Mono, monospace", fontWeight: 600, color: "#111110" }}>{report.trends?.length ?? 0}</span> {t("mi.trends_found")}
                      </span>
                    </div>
                    {report && (
                      <div style={{ marginTop: 12 }}>
                        <button
                          onClick={generateMiReport}
                          disabled={generatingReport}
                          style={{ padding: "6px 14px", background: "#C9A84C", color: "#111110", border: "none", borderRadius: 4, fontFamily: "DM Sans, sans-serif", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer" }}
                        >
                          {generatingReport ? "Gerando..." : "Gerar Relatório"}
                        </button>
                      </div>
                    )}
                  </div>

                  <HighlightedSection items={report.highlighted} />

                  <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #E8E5E0", marginBottom: 20 }}>
                    {FEED_TABS.map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontFamily: "DM Sans, sans-serif",
                          background: "none",
                          border: "none",
                          borderBottom: activeTab === tab ? "2px solid #C9A84C" : "2px solid transparent",
                          color: activeTab === tab ? "#111110" : "#8A8A8A",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {tabLabel(tab)}
                      </button>
                    ))}
                  </div>

                  {filteredArticles.length === 0 ? (
                    <p className="font-sans text-sm text-we-gray py-6 text-center">No articles in this category.</p>
                  ) : (
                    filteredArticles.map((article) => (
                      <ArticleCard key={article.id} article={article} onBookmark={handleBookmark} />
                    ))
                  )}

                  {history.length > 0 && (
                    <div style={{ marginTop: 32 }}>
                      <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("mi.search_history")}</p>
                      <SearchHistory history={history} />
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Trends tab */}
          {viewTab === "trends" && (
            <div>
              {!report ? (
                <p className="font-sans text-sm text-we-gray py-6 text-center">{t("mi.no_report_yet")}</p>
              ) : (
                <TrendsSection trends={report.trends} />
              )}
            </div>
          )}

          {/* Competitors tab */}
          {viewTab === "competitors" && (
            <div>
              {!report ? (
                <p className="font-sans text-sm text-we-gray py-6 text-center">{t("mi.no_report_yet")}</p>
              ) : (
                <CompetitorTable activity={report.competitor_activity} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
