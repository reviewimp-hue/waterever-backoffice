import { useState } from "react";
import { CheckCircle, AlertTriangle, XCircle, Clock } from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusIcon({ status }) {
  if (status === "success") return <CheckCircle size={14} style={{ color: "#C9A84C" }} />;
  if (status === "warning") return <AlertTriangle size={14} style={{ color: "#8A6820" }} />;
  if (status === "failed")  return <XCircle size={14} style={{ color: "#8A3030" }} />;
  if (status === "pending") return <Clock size={14} style={{ color: "#2C5F7A" }} />;
  return null;
}

function PendingBadge() {
  return (
    <span
      className="font-sans text-2xs uppercase tracking-widest px-2 py-0.5 rounded"
      style={{ background: "#E8EFF6", color: "#2C5F7A", letterSpacing: "0.08em", fontSize: 9 }}
    >
      Pending approval
    </span>
  );
}

function FeedItem({ item, onApprove, onReject }) {
  return (
    <div
      className="px-5 py-4 flex items-start gap-3 hover:bg-we-soft-white transition-colors"
      style={{ borderBottom: "1px solid #F0EDE8" }}
    >
      <div className="mt-0.5 shrink-0">
        <StatusIcon status={item.status} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <span className="font-sans font-medium text-we-black" style={{ fontSize: 12 }}>
            {item.agent_name}
          </span>
          {item.department && (
            <span
              className="font-sans uppercase tracking-widest"
              style={{ fontSize: 9, color: "#B0ADA8", letterSpacing: "0.1em" }}
            >
              {item.department}
            </span>
          )}
          {item.requires_approval && !item.approved && <PendingBadge />}
        </div>

        <p className="font-sans text-we-gray leading-snug" style={{ fontSize: 12 }}>
          {item.description}
        </p>

        {item.requires_approval && !item.approved && (
          <div className="flex gap-4 mt-2">
            <button
              onClick={() => onApprove?.(item.id)}
              className="font-sans font-medium transition-colors"
              style={{ fontSize: 12, color: "#8A6820" }}
            >
              Approve
            </button>
            <button
              onClick={() => onReject?.(item.id)}
              className="font-sans transition-colors"
              style={{ fontSize: 12, color: "#8A3030" }}
            >
              Reject
            </button>
          </div>
        )}
      </div>

      <span
        className="font-sans shrink-0"
        style={{ fontSize: 10, color: "#B0ADA8", marginTop: 1 }}
      >
        {item.timestamp}
      </span>
    </div>
  );
}

// ─── AgentFeed ────────────────────────────────────────────────────────────────

export default function AgentFeed({ items = [], maxItems = 20, showDepartment = false }) {
  const [localItems, setLocalItems] = useState(items);

  const handleApprove = (id) => {
    if (!window.confirm("Approve this action?")) return;
    setLocalItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, approved: true, requires_approval: false } : it))
    );
  };

  const handleReject = (id) => {
    if (!window.confirm("Reject and discard this action?")) return;
    setLocalItems((prev) => prev.filter((it) => it.id !== id));
  };

  const visible = localItems.slice(0, maxItems);

  if (visible.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="font-display font-light text-we-mid-gray" style={{ fontSize: 18 }}>
          No agent activity yet
        </p>
      </div>
    );
  }

  return (
    <div className="bg-we-pure-white rounded-md overflow-hidden" style={{ border: "1px solid #E8E5E0" }}>
      {visible.map((item) => (
        <FeedItem
          key={item.id}
          item={{ ...item, department: showDepartment ? item.department : undefined }}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      ))}
    </div>
  );
}
