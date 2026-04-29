import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle, Edit3 } from "lucide-react";

// ─── ApprovalCard ─────────────────────────────────────────────────────────────
// Shows agent-generated output that requires human approval before execution.

export default function ApprovalCard({ item, onApprove, onReject }) {
  const { t } = useTranslation();
  const [editMode, setEditMode]     = useState(false);
  const [editedPreview, setEdited]  = useState(item.output_preview ?? "");
  const [resolved, setResolved]     = useState(false);
  const [resolvedBy, setResolvedBy] = useState(null);
  const [resolvedAt, setResolvedAt] = useState(null);

  const handleApprove = () => {
    if (!window.confirm(t('agent.approve_execute_confirm', { agent: item.agent_name }))) return;
    const ts = new Date().toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });
    setResolved(true);
    setResolvedBy("You");
    setResolvedAt(ts);
    onApprove?.(item.id, editedPreview);
  };

  const handleReject = () => {
    if (!window.confirm(t('agent.reject_confirm'))) return;
    onReject?.(item.id);
  };

  const handleEditApprove = () => {
    setEditMode(false);
    handleApprove();
  };

  return (
    <div
      className="bg-we-pure-white rounded-md"
      style={{ border: "1px solid #E8E5E0" }}
    >
      {/* Header */}
      <div
        className="px-6 py-4 flex items-start justify-between gap-3"
        style={{ borderBottom: "1px solid #F0EDE8" }}
      >
        <div>
          <p className="font-sans font-medium text-we-black" style={{ fontSize: 13 }}>
            {item.agent_name}
          </p>
          <p className="font-sans text-we-gray mt-0.5" style={{ fontSize: 12 }}>
            {item.description}
          </p>
        </div>
        <span
          className="font-sans uppercase tracking-widest rounded shrink-0"
          style={{
            fontSize: 9,
            padding: "3px 10px",
            letterSpacing: "0.08em",
            background: resolved ? "#F5EDD6" : "#E8EFF6",
            color:      resolved ? "#8A6820"  : "#2C5F7A",
          }}
        >
          {resolved ? t('agent.approved_badge') : t('agent.pending_badge')}
        </span>
      </div>

      {/* Context */}
      {item.context && (
        <div className="px-6 pt-4">
          <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-1" style={{ fontSize: 9 }}>
            Context
          </p>
          <p className="font-sans text-we-gray" style={{ fontSize: 12 }}>{item.context}</p>
        </div>
      )}

      {/* Output preview */}
      {item.output_preview && (
        <div className="px-6 pt-4">
          <p className="font-sans uppercase tracking-widest text-we-mid-gray mb-2" style={{ fontSize: 9 }}>
            Preview
          </p>
          {editMode ? (
            <textarea
              className="w-full font-sans text-we-charcoal rounded-md p-3 resize-none"
              style={{ fontSize: 12, border: "1.5px solid #C9A84C", background: "#FEFCF8", minHeight: 100, outline: "none" }}
              value={editedPreview}
              onChange={(e) => setEdited(e.target.value)}
            />
          ) : (
            <div
              className="rounded-md p-4 font-sans text-we-charcoal"
              style={{ fontSize: 12, background: "#F8F6F3", border: "1px solid #E8E5E0", lineHeight: 1.6 }}
            >
              {editedPreview}
            </div>
          )}
        </div>
      )}

      {/* Actions / resolved state */}
      <div className="px-6 py-4 mt-2">
        {resolved ? (
          <p className="font-sans text-we-mid-gray" style={{ fontSize: 11 }}>
            <CheckCircle size={12} style={{ display: "inline", marginRight: 5, color: "#C9A84C" }} />
            {t('agent.approved_by', { who: resolvedBy, when: resolvedAt })}
          </p>
        ) : (
          <div className="flex items-center gap-5">
            <button
              onClick={handleApprove}
              className="inline-flex items-center gap-2 font-sans font-medium rounded"
              style={{
                fontSize: 12,
                padding: "7px 20px",
                background: "#C9A84C",
                color: "#111110",
                border: "none",
              }}
            >
              {t('agent.approve_execute')}
            </button>

            {item.output_preview && !editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-1.5 font-sans text-we-charcoal rounded transition-colors hover:bg-we-warm-white"
                style={{ fontSize: 12, padding: "7px 16px", border: "1px solid #E8E5E0" }}
              >
                <Edit3 size={12} /> {t('agent.edit_before')}
              </button>
            )}

            {editMode && (
              <button
                onClick={handleEditApprove}
                className="inline-flex items-center gap-1.5 font-sans text-we-charcoal rounded transition-colors"
                style={{ fontSize: 12, padding: "7px 16px", border: "1px solid #C9A84C", color: "#8A6820" }}
              >
                {t('agent.save_approve')}
              </button>
            )}

            <button
              onClick={handleReject}
              className="font-sans transition-colors"
              style={{ fontSize: 12, color: "#8A3030" }}
            >
              {t('dashboard.reject')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
