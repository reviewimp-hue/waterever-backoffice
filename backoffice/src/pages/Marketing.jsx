import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plus, Download, Filter, Camera, MessageCircle, Check, X } from "lucide-react";
import Badge from "../components/ui/Badge";

const API = "http://localhost:5002/api";

// ─── Channel colours & icons ──────────────────────────────────────────────────

const CHANNEL_STYLE = {
  instagram: { bg: "#F9E8FF", color: "#9B3EC2", label: "Instagram" },
  tiktok:    { bg: "#1A1A1A", color: "#FFFFFF", label: "TikTok" },
  whatsapp:  { bg: "#E8F8EE", color: "#128C7E", label: "WhatsApp" },
  email:     { bg: "#EEF2FF", color: "#4338CA", label: "Email" },
};

const CHANNEL_ICON = {
  Instagram: <Camera size={13} />,
  WhatsApp:  <MessageCircle size={13} />,
  TikTok:    <span style={{ fontSize: 11, fontFamily: "DM Mono, monospace" }}>TT</span>,
};

const OBJECTIVE_STYLE = {
  brand_awareness: { bg: "#EEF2FF", color: "#4338CA" },
  conversion:      { bg: "#F5EDD6", color: "#8A6820" },
  engagement:      { bg: "#E8F5EE", color: "#4A9E6B" },
  retention:       { bg: "#F5E8E8", color: "#8A3030" },
};

const APPROVAL_STATUS_STYLE = {
  pending_review: { bg: "#E8EFF6", color: "#2C5F7A", label: "Pending Review" },
  approved:       { bg: "#F5EDD6", color: "#8A6820", label: "Approved" },
  rejected:       { bg: "#F5F0F0", color: "#8A3030", label: "Rejected" },
};

// ─── Tiny helpers ─────────────────────────────────────────────────────────────

function Pill({ label, bg, color }) {
  return (
    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", background: bg, color, textTransform: "capitalize" }}>
      {label}
    </span>
  );
}

function ScoreRing({ score }) {
  const color = score >= 70 ? "#4A9E6B" : score >= 50 ? "#C9A84C" : "#8A3030";
  return (
    <div className="flex flex-col items-center">
      <p className="font-display font-light" style={{ fontSize: 56, color, lineHeight: 1 }}>{score}</p>
      <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mt-1">/100</p>
    </div>
  );
}

// ─── Overview tab ─────────────────────────────────────────────────────────────

function Overview({ perfData, captionsQueue }) {
  const { t } = useTranslation();
  const analysis = perfData?.analysis ?? {};
  const socialMetrics = perfData?.social_metrics ?? {};
  const pendingCount = (captionsQueue ?? []).filter((c) => c.status === "pending_review").length;

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: t("marketing.overall_score"), value: analysis.overall_score != null ? <ScoreRing score={analysis.overall_score} /> : "—" },
          { label: "Instagram Reach",      value: (socialMetrics.instagram?.reach ?? 0).toLocaleString("pt-BR") },
          { label: "TikTok Views",         value: (socialMetrics.tiktok?.views ?? 0).toLocaleString("pt-BR") },
          { label: t("marketing.pending_review"), value: pendingCount, valueColor: pendingCount > 0 ? "#8A6820" : "#4A9E6B" },
        ].map((k) => (
          <div key={k.label} className="bg-we-pure-white rounded-md px-5 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-3">{k.label}</p>
            {typeof k.value === "object" && !k.value?.$$typeof
              ? k.value
              : <p className="font-display font-light text-3xl" style={{ color: k.valueColor ?? "#1A1A1A" }}>{k.value}</p>
            }
          </div>
        ))}
      </div>

      {!analysis.highlights ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("marketing.run_agents_hint")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-6">
          {/* Highlights */}
          <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("marketing.highlights")}</p>
            <ul className="space-y-2">
              {(analysis.highlights ?? []).map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span style={{ color: "#4A9E6B", fontSize: 14, lineHeight: 1.4 }}>✓</span>
                  <span className="font-sans text-sm text-we-charcoal">{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Concerns */}
          <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("marketing.concerns")}</p>
            <ul className="space-y-2">
              {(analysis.concerns ?? []).map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span style={{ color: "#8A6820", fontSize: 14, lineHeight: 1.4 }}>⚠</span>
                  <span className="font-sans text-sm text-we-charcoal">{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Next week priorities */}
          <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("marketing.next_week_priorities")}</p>
            <ol className="space-y-2 list-none">
              {(analysis.next_week_priorities ?? []).map((p, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="font-mono text-xs text-we-mid-gray mt-0.5">{i + 1}.</span>
                  <span className="font-sans text-sm text-we-charcoal">{p}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* SKU recommendations */}
          <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("marketing.sku_recommendations")}</p>
            <div className="space-y-3">
              {Object.entries(analysis.sku_recommendations ?? {}).map(([sku, rec]) => (
                <div key={sku}>
                  <p className="font-mono text-xs text-we-mid-gray mb-0.5">{sku}</p>
                  <p className="font-sans text-sm text-we-charcoal">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Channel recommendations */}
      {analysis.channel_recommendations && (
        <div className="bg-we-pure-white rounded-md px-6 py-5" style={{ border: "1px solid #E8E5E0" }}>
          <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray mb-4">{t("marketing.channel_recommendations")}</p>
          <div className="grid grid-cols-4 gap-4">
            {Object.entries(analysis.channel_recommendations).map(([ch, rec]) => {
              const cs = CHANNEL_STYLE[ch] ?? { bg: "#F0EDE8", color: "#3A3838" };
              return (
                <div key={ch} className="rounded-md px-4 py-3" style={{ background: cs.bg }}>
                  <p className="font-sans font-medium capitalize mb-1" style={{ fontSize: 12, color: cs.color }}>{ch}</p>
                  <p className="font-sans text-xs text-we-charcoal">{rec}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Calendar tab ─────────────────────────────────────────────────────────────

const DAYS_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function CalendarTab({ calendarData }) {
  const { t } = useTranslation();

  if (!calendarData) {
    return <p className="font-sans text-sm text-we-gray py-12 text-center">{t("marketing.run_agents_hint")}</p>;
  }

  const posts = calendarData.posts ?? [];
  const byDay = {};
  for (const p of posts) {
    if (!byDay[p.day]) byDay[p.day] = [];
    byDay[p.day].push(p);
  }

  return (
    <div className="space-y-4">
      {calendarData.strategy_note && (
        <div className="rounded-md px-5 py-3" style={{ background: "#F8F3E8", border: "1px solid #E8D5A0" }}>
          <span className="font-sans text-xs text-we-charcoal">
            <span className="font-medium" style={{ color: "#8A6820" }}>Strategy: </span>
            {calendarData.strategy_note}
          </span>
        </div>
      )}

      <div className="grid grid-cols-7 gap-3">
        {DAYS_ORDER.map((day) => {
          const dayPosts = byDay[day] ?? [];
          const firstPost = posts.find((p) => p.day === day);
          return (
            <div key={day} className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0", minHeight: 180 }}>
              <div className="px-3 py-2" style={{ borderBottom: "1px solid #E8E5E0", background: "#F8F6F3" }}>
                <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{day.slice(0, 3)}</p>
                {firstPost && <p className="font-mono text-xs text-we-gray">{firstPost.date?.slice(5)}</p>}
              </div>
              <div className="p-2 space-y-2">
                {dayPosts.length === 0 ? (
                  <p className="font-sans text-xs text-we-mid-gray py-2 text-center">{t("marketing.no_posts")}</p>
                ) : (
                  dayPosts.map((p, i) => {
                    const cs = CHANNEL_STYLE[p.channel] ?? { bg: "#F0EDE8", color: "#3A3838" };
                    const os = OBJECTIVE_STYLE[p.objective] ?? { bg: "#F0EDE8", color: "#3A3838" };
                    return (
                      <div key={i} className="rounded p-2 space-y-1.5" style={{ background: "#F8F6F3", border: "1px solid #EEEBE6" }}>
                        <div className="flex items-center gap-1 flex-wrap">
                          <Pill label={p.channel} bg={cs.bg} color={cs.color} />
                          <Pill label={p.format} bg="#F0EDE8" color="#3A3838" />
                        </div>
                        {p.sku_focus && p.sku_focus !== "brand" && (
                          <p className="font-mono" style={{ fontSize: 9, color: "#8A8A8A" }}>{p.sku_focus}</p>
                        )}
                        <p className="font-sans text-we-charcoal leading-snug" style={{ fontSize: 10 }}>{p.caption_brief}</p>
                        <Pill label={p.objective?.replace("_", " ")} bg={os.bg} color={os.color} />
                        {p.best_time && (
                          <p className="font-mono" style={{ fontSize: 9, color: "#8A8A8A" }}>{p.best_time}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="font-sans text-2xs text-we-mid-gray text-right tracking-widest uppercase">
        {calendarData.total_posts} posts · {calendarData.week_start} → {calendarData.week_end}
      </p>
    </div>
  );
}

// ─── Approval Queue tab ───────────────────────────────────────────────────────

function ApprovalQueue({ captionsQueue, setCaptionsQueue }) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState(null);
  const [acting, setActing] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const pending = (captionsQueue ?? []).filter((c) => c.status === "pending_review");
  const reviewed = (captionsQueue ?? []).filter((c) => c.status !== "pending_review");

  const selected = (captionsQueue ?? []).find((c) => c.id === selectedId) ?? pending[0];

  const doAction = async (action) => {
    if (!selected) return;
    setActing(true);
    try {
      await fetch(`${API}/marketing/agents/captions-queue/${selected.id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      setCaptionsQueue((prev) =>
        prev.map((c) => c.id === selected.id ? { ...c, status: action === "approve" ? "approved" : "rejected" } : c)
      );
      showToast(action === "approve" ? t("marketing.caption_approved") : t("marketing.caption_rejected"));
      const next = pending.find((c) => c.id !== selected.id);
      setSelectedId(next?.id ?? null);
    } catch {
      showToast("Error — please retry");
    } finally {
      setActing(false);
    }
  };

  const displayItem = selected ?? pending[0];
  const statusStyle = APPROVAL_STATUS_STYLE[displayItem?.status] ?? APPROVAL_STATUS_STYLE.pending_review;

  return (
    <div>
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0", borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast}
        </div>
      )}

      {pending.length === 0 && (
        <div className="mb-4 rounded-md px-5 py-3" style={{ background: "#E8F5EE", border: "1px solid #B0D9C0" }}>
          <p className="font-sans text-sm" style={{ color: "#4A9E6B" }}>✓ No items pending review</p>
        </div>
      )}

      <div className="grid gap-5" style={{ gridTemplateColumns: "320px 1fr" }}>
        {/* Left list */}
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <div className="px-5 py-4" style={{ borderBottom: "1px solid #E8E5E0" }}>
            <p className="font-sans text-2xs uppercase tracking-widest text-we-mid-gray">{t("marketing.approval_queue_tab")}</p>
          </div>
          {(captionsQueue ?? []).length === 0 ? (
            <p className="font-sans text-xs text-we-mid-gray px-5 py-6">{t("marketing.run_agents_hint")}</p>
          ) : (
            [...pending, ...reviewed].map((item) => {
              const st = APPROVAL_STATUS_STYLE[item.status] ?? APPROVAL_STATUS_STYLE.pending_review;
              const cs = CHANNEL_STYLE.instagram;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className="w-full text-left px-5 py-4 transition-colors"
                  style={{ borderBottom: "1px solid #F0EDE8", background: displayItem?.id === item.id ? "#F8F6F3" : "#FFFFFF" }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Camera size={11} style={{ color: cs.color }} />
                    <span className="font-mono font-medium text-we-black" style={{ fontSize: 11 }}>{item.sku_id} — {item.format}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-sans text-we-mid-gray" style={{ fontSize: 10 }}>{item.objective?.replace("_", " ")}</span>
                    <span style={{ fontSize: 9, padding: "2px 6px", borderRadius: 999, background: st.bg, color: st.color, fontWeight: 600 }}>{st.label}</span>
                  </div>
                  <p className="font-mono text-we-mid-gray mt-0.5" style={{ fontSize: 9 }}>{item.created_at?.slice(0, 16).replace("T", " ")}</p>
                </button>
              );
            })
          )}
        </div>

        {/* Right preview */}
        {displayItem ? (
          <div className="bg-we-pure-white rounded-md" style={{ border: "1px solid #E8E5E0" }}>
            <div className="px-6 py-5 flex items-start justify-between" style={{ borderBottom: "1px solid #E8E5E0" }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Camera size={13} style={{ color: "#9B3EC2" }} />
                  <p className="font-sans font-medium text-we-black" style={{ fontSize: 14 }}>
                    {displayItem.sku_id} — {displayItem.sku_name}
                  </p>
                </div>
                <div className="flex gap-3 flex-wrap">
                  <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>Format: <span className="font-mono">{displayItem.format}</span></span>
                  <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>Objective: {displayItem.objective?.replace("_", " ")}</span>
                  {displayItem.tone_notes && (
                    <span className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>Tone: {displayItem.tone_notes?.slice(0, 60)}</span>
                  )}
                </div>
              </div>
              <span style={{ fontSize: 9, padding: "3px 10px", borderRadius: 999, background: statusStyle.bg, color: statusStyle.color, fontWeight: 600 }}>
                {statusStyle.label}
              </span>
            </div>

            <div className="px-6 py-5">
              <pre className="font-sans text-we-charcoal rounded-md p-4 whitespace-pre-wrap" style={{ fontSize: 13, background: "#F8F6F3", border: "1px solid #E8E5E0", lineHeight: 1.7 }}>
                {displayItem.caption}
              </pre>
              <p className="font-sans text-we-mid-gray mt-2 text-right" style={{ fontSize: 11 }}>
                {displayItem.char_count} {t("marketing.char_count")}
              </p>
            </div>

            <div className="px-6 pb-5">
              {displayItem.status === "pending_review" ? (
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => doAction("approve")}
                    disabled={acting}
                    className="inline-flex items-center gap-2 font-sans font-medium rounded"
                    style={{ fontSize: 12, padding: "8px 22px", background: acting ? "#E8E5E0" : "#C9A84C", color: acting ? "#B0ADA8" : "#111110" }}
                  >
                    <Check size={13} /> {t("marketing.approve")}
                  </button>
                  <button
                    onClick={() => doAction("reject")}
                    disabled={acting}
                    className="inline-flex items-center gap-1.5 font-sans"
                    style={{ fontSize: 12, color: "#8A3030" }}
                  >
                    <X size={12} /> {t("marketing.reject")}
                  </button>
                </div>
              ) : (
                <p className="font-sans text-we-mid-gray" style={{ fontSize: 12 }}>
                  {displayItem.status === "approved" ? "✓ Approved" : "✗ Rejected"}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-we-pure-white rounded-md flex items-center justify-center" style={{ border: "1px solid #E8E5E0", minHeight: 300 }}>
            <p className="font-display font-light text-we-mid-gray" style={{ fontSize: 18 }}>Select an item to preview</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Agent Log tab ─────────────────────────────────────────────────────────────

function AgentLogTab() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/supply-chain/agents/log`);
      const data = await res.json();
      const mktLogs = (data.logs ?? []).filter((l) => l.department === "marketing");
      setLogs(mktLogs);
    } catch { /* keep */ } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <p className="font-sans text-sm text-we-gray">
          <span className="font-medium text-we-black">{logs.length}</span> executions logged
        </p>
        <button onClick={fetchLogs} className="font-sans text-xs tracking-widest uppercase text-we-charcoal px-4 py-2 rounded" style={{ border: "1px solid #E8E5E0" }}>
          ↻ {t("common.refresh")}
        </button>
      </div>
      {loading ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("common.loading")}</p>
      ) : logs.length === 0 ? (
        <p className="font-sans text-sm text-we-gray py-8 text-center">{t("marketing.run_agents_hint")}</p>
      ) : (
        <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
          <table className="w-full">
            <thead>
              <tr className="bg-we-soft-white">
                {["Timestamp", "Agent", "Status", "Summary"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-sans text-2xs uppercase tracking-widest text-we-mid-gray font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((l, i) => {
                const statusColor = l.status === "ok" ? "#4A9E6B" : l.status === "warning" ? "#8A6820" : "#8A3030";
                const statusBg    = l.status === "ok" ? "#E8F5EE" : l.status === "warning" ? "#F5EDD6" : "#F5E8E8";
                return (
                  <tr key={i} style={{ borderTop: "1px solid #E8E5E0", background: i % 2 === 0 ? "#FFFFFF" : "#F8F6F3" }}>
                    <td className="px-5 py-4 font-mono text-xs text-we-gray whitespace-nowrap">{l.timestamp?.replace("T", " ").slice(0, 19)}</td>
                    <td className="px-5 py-4 font-mono text-xs text-we-charcoal">{l.agent}</td>
                    <td className="px-5 py-4">
                      <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: statusBg, color: statusColor, textTransform: "capitalize" }}>{l.status}</span>
                    </td>
                    <td className="px-5 py-4 font-sans text-xs text-we-gray">{l.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TABS = [
  { id: "overview",       key: "marketing.tab_overview" },
  { id: "calendar",       key: "marketing.tab_calendar" },
  { id: "approval_queue", key: "marketing.tab_approval" },
  { id: "agent_log",      key: "marketing.tab_agent_log" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function Marketing() {
  const { t } = useTranslation();
  const { tab: activeTab = "overview" } = useParams();
  const navigate = useNavigate();
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState(null);
  const [calendarData, setCalendarData] = useState(null);
  const [captionsQueue, setCaptionsQueue] = useState([]);
  const [tiktokQueue, setTiktokQueue] = useState([]);
  const [perfData, setPerfData] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 4000); };

  const fetchMarketingData = useCallback(async () => {
    try {
      const [calendar, captions, tiktok, perf] = await Promise.all([
        fetch(`${API}/marketing/agents/content-calendar`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
        fetch(`${API}/marketing/agents/captions-queue`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
        fetch(`${API}/marketing/agents/tiktok-queue`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
        fetch(`${API}/marketing/agents/performance`, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      ]);
      if (calendar.data) setCalendarData(calendar.data);
      setCaptionsQueue(captions.data ?? []);
      setTiktokQueue(tiktok.data ?? []);
      if (perf.data) setPerfData(perf.data);
    } catch (err) {
      console.error("Marketing data fetch error:", err);
    }
  }, []);

  useEffect(() => { fetchMarketingData(); }, [fetchMarketingData]);

  const runMarketingAgents = async () => {
    setRunning(true);
    try {
      const res = await fetch(`${API}/marketing/agents/run-all`, { method: "POST" });
      const data = await res.json();
      if (data.status === "ok") {
        showToast(t("marketing.agents_completed"));
        await fetchMarketingData();
      } else {
        showToast(t("marketing.agents_failed"));
      }
    } catch {
      showToast(t("marketing.agents_failed"));
    } finally {
      setRunning(false);
    }
  };

  const pendingCount = captionsQueue.filter((c) => c.status === "pending_review").length;

  return (
    <div className="space-y-8">
      {toast && (
        <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 99, background: "#F5EDD6", color: "#8A6820", border: "1px solid #E8D5A0", borderRadius: 6, padding: "12px 20px", fontFamily: "DM Sans, sans-serif", fontSize: 13 }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display font-light text-3xl tracking-wide text-we-black">{t("marketing.title")}</h1>
          <p className="font-sans text-sm text-we-gray mt-1 tracking-wide">{t("marketing.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={runMarketingAgents}
            disabled={running}
            className="inline-flex items-center gap-1.5 font-sans text-xs tracking-widest uppercase px-4 py-2.5 rounded transition-colors"
            style={{ border: `1px solid ${running ? "#E8E5E0" : "#C9A84C"}`, color: running ? "#B0ADA8" : "#C9A84C", background: "transparent", cursor: running ? "not-allowed" : "pointer" }}
          >
            {running ? t("common.loading") : "▷ " + t("marketing.run_agents")}
          </button>
          <button className="inline-flex items-center gap-2 bg-we-black text-we-soft-white font-sans text-xs tracking-widest uppercase px-5 py-2.5 rounded">
            <Plus size={13} /> {t("marketing.new_campaign")}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0" style={{ borderBottom: "1px solid #E8E5E0" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => navigate(`/marketing/${tab.id}`)}
            className={`font-sans text-sm px-6 pb-3 tracking-wide transition-colors relative ${
              activeTab === tab.id
                ? "text-we-black border-b-2 border-we-gold"
                : "text-we-mid-gray hover:text-we-charcoal border-b-2 border-transparent"
            }`}
          >
            {t(tab.key)}
            {tab.id === "approval_queue" && pendingCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center font-sans font-bold rounded-full" style={{ fontSize: 9, width: 16, height: 16, background: "#C9A84C", color: "#FFF" }}>
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "overview"       && <Overview perfData={perfData} captionsQueue={captionsQueue} />}
      {activeTab === "calendar"       && <CalendarTab calendarData={calendarData} />}
      {activeTab === "approval_queue" && <ApprovalQueue captionsQueue={captionsQueue} setCaptionsQueue={setCaptionsQueue} />}
      {activeTab === "agent_log"      && <AgentLogTab />}
    </div>
  );
}
