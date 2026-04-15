import { useState } from "react";
import { CheckCircle, AlertTriangle, XCircle, Clock, ChevronRight, X, Play } from "lucide-react";

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  success: { bg: "#F5EDD6", color: "#8A6820", label: "Success",  Icon: CheckCircle  },
  warning: { bg: "#F5F0E8", color: "#6B6868", label: "Warning",  Icon: AlertTriangle },
  failed:  { bg: "#F5F0F0", color: "#8A3030", label: "Failed",   Icon: XCircle      },
  pending: { bg: "#E8EFF6", color: "#2C5F7A", label: "Pending",  Icon: Clock        },
};

const FILTER_OPTIONS = ["All", "Success", "Warning", "Failed", "Pending"];

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.warning;
  return (
    <span
      className="inline-flex items-center gap-1 font-sans font-medium uppercase tracking-widest rounded"
      style={{ background: cfg.bg, color: cfg.color, fontSize: 9, padding: "2px 8px", letterSpacing: "0.08em" }}
    >
      <cfg.Icon size={10} />
      {cfg.label}
    </span>
  );
}

// ─── Slide-over ───────────────────────────────────────────────────────────────

function SlideOver({ log, onClose }) {
  if (!log) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: "rgba(17,17,16,0.25)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-we-pure-white h-full overflow-y-auto"
        style={{ width: 520, borderLeft: "1px solid #E8E5E0" }}
      >
        {/* Header */}
        <div
          className="px-8 py-6 flex items-center justify-between"
          style={{ borderBottom: "1px solid #E8E5E0" }}
        >
          <div>
            <p className="font-sans font-medium text-we-black" style={{ fontSize: 14 }}>{log.agent}</p>
            <p className="font-sans text-we-mid-gray mt-0.5" style={{ fontSize: 12 }}>{log.timestamp}</p>
          </div>
          <button onClick={onClose} className="text-we-mid-gray hover:text-we-charcoal transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-8 py-6 space-y-6">
          <div>
            <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 10 }}>Status</p>
            <StatusBadge status={log.status} />
          </div>
          <div>
            <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 10 }}>Input summary</p>
            <p className="font-sans text-we-charcoal" style={{ fontSize: 13 }}>{log.input_summary}</p>
          </div>
          <div>
            <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 10 }}>Output summary</p>
            <p className="font-sans text-we-charcoal" style={{ fontSize: 13 }}>{log.output_summary}</p>
          </div>
          {log.output_json && (
            <div>
              <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 10 }}>Output JSON</p>
              <pre
                className="font-mono rounded-md p-4 overflow-x-auto"
                style={{ fontSize: 11, background: "#F8F6F3", border: "1px solid #E8E5E0", color: "#3A3838" }}
              >
                {JSON.stringify(log.output_json, null, 2)}
              </pre>
            </div>
          )}
          <div>
            <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 10 }}>Duration</p>
            <p className="font-sans text-we-charcoal" style={{ fontSize: 13 }}>{log.duration}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── AgentLogTable ────────────────────────────────────────────────────────────

export default function AgentLogTable({ logs = [], department = "", agentFilters = [] }) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [agentFilter, setAgentFilter]   = useState("All");
  const [selected, setSelected]         = useState(null);

  const filtered = logs.filter((l) => {
    const byStatus = statusFilter === "All" || l.status === statusFilter.toLowerCase();
    const byAgent  = agentFilter  === "All" || l.agent  === agentFilter;
    return byStatus && byAgent;
  });

  const handleRunNow = (agent) => {
    if (!window.confirm(`Run agent "${agent}" now?`)) return;
    // production: POST /api/agents/run { agent, department }
    alert(`Agent "${agent}" queued for execution.`);
  };

  return (
    <>
      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap mb-5">
        {/* Status pills */}
        {FILTER_OPTIONS.map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className="font-sans font-medium rounded-full transition-colors"
            style={{
              fontSize: 11,
              padding: "4px 14px",
              letterSpacing: "0.04em",
              background: statusFilter === f ? "#111110" : "#F0EDE8",
              color:      statusFilter === f ? "#F8F6F3" : "#6B6868",
              border: "none",
            }}
          >
            {f}
          </button>
        ))}

        {/* Agent filter pills */}
        {agentFilters.length > 0 && (
          <>
            <div style={{ width: 1, height: 20, background: "#E8E5E0", margin: "0 4px" }} />
            {["All", ...agentFilters].map((a) => (
              <button
                key={a}
                onClick={() => setAgentFilter(a)}
                className="font-sans rounded-full transition-colors"
                style={{
                  fontSize: 11,
                  padding: "4px 12px",
                  fontFamily: "DM Mono, monospace",
                  background: agentFilter === a ? "#F5EDD6" : "#F8F6F3",
                  color:      agentFilter === a ? "#8A6820"  : "#B0ADA8",
                  border: agentFilter === a ? "1px solid #E8D5A0" : "1px solid #E8E5E0",
                }}
              >
                {a}
              </button>
            ))}
          </>
        )}
      </div>

      {/* Table */}
      <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
        <table className="w-full">
          <thead>
            <tr className="bg-we-soft-white">
              {["Agent", "Status", "Input summary", "Output summary", "Duration", "Timestamp", "Actions"].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left font-sans uppercase tracking-widest text-we-mid-gray font-medium"
                  style={{ fontSize: 10 }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center">
                  <p className="font-display font-light text-we-mid-gray" style={{ fontSize: 16 }}>
                    No log entries match this filter
                  </p>
                </td>
              </tr>
            )}
            {filtered.map((log, i) => (
              <tr
                key={log.id ?? i}
                className="hover:bg-we-soft-white transition-colors"
                style={{
                  borderTop: "1px solid #E8E5E0",
                  background: i % 2 === 0 ? "#FFFFFF" : "#F0EDE8",
                  height: 52,
                }}
              >
                <td className="px-5 py-3 font-mono text-we-charcoal" style={{ fontSize: 12 }}>{log.agent}</td>
                <td className="px-5 py-3"><StatusBadge status={log.status} /></td>
                <td className="px-5 py-3 font-sans text-we-gray max-w-xs truncate" style={{ fontSize: 12 }}>{log.input_summary}</td>
                <td className="px-5 py-3 font-sans text-we-gray max-w-xs truncate" style={{ fontSize: 12 }}>{log.output_summary}</td>
                <td className="px-5 py-3 font-mono text-we-mid-gray" style={{ fontSize: 11 }}>{log.duration}</td>
                <td className="px-5 py-3 font-sans text-we-mid-gray whitespace-nowrap" style={{ fontSize: 11 }}>{log.timestamp}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelected(log)}
                      className="font-sans text-we-charcoal hover:text-we-black transition-colors inline-flex items-center gap-1"
                      style={{ fontSize: 12 }}
                    >
                      View details <ChevronRight size={11} />
                    </button>
                    <button
                      onClick={() => handleRunNow(log.agent)}
                      className="inline-flex items-center gap-1 font-sans text-we-mid-gray hover:text-we-charcoal transition-colors rounded"
                      style={{ fontSize: 11, padding: "2px 8px", border: "1px solid #E8E5E0" }}
                    >
                      <Play size={10} /> Run
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SlideOver log={selected} onClose={() => setSelected(null)} />
    </>
  );
}
