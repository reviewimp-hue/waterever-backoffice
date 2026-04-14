/**
 * Badge — quiet luxury status indicator.
 * Black, white, and gold palette only. No bright colors.
 */

const VARIANTS = {
  // CRM lead statuses
  new:        { bg: "#F0EDE8", color: "#B0ADA8" },   // Draft
  contacted:  { bg: "#F8F6F3", color: "#3A3838" },   // In progress
  replied:    { bg: "#F5F0E8", color: "#6B6868" },   // Warning / Pending
  qualified:  { bg: "#F5EDD6", color: "#8A6820" },   // Active / OK
  closed:     { bg: "#111110", color: "#F8F6F3" },   // Closed — deep-black

  // Enrichment statuses
  full:       { bg: "#F5EDD6", color: "#8A6820" },   // Active / OK
  partial:    { bg: "#F5F0E8", color: "#6B6868" },   // Warning
  none:       { bg: "#F0EDE8", color: "#B0ADA8" },   // Draft

  // Generic statuses
  active:     { bg: "#F5EDD6", color: "#8A6820" },   // Active / OK
  warning:    { bg: "#F5F0E8", color: "#6B6868" },   // Warning
  error:      { bg: "#F5F0F0", color: "#8A3030" },   // Error / Critical
  inactive:   { bg: "#F0EDE8", color: "#B0ADA8" },   // Draft / Inactive
  unknown:    { bg: "#F0EDE8", color: "#B0ADA8" },   // Draft fallback
};

export default function Badge({ status, label }) {
  const style = VARIANTS[status] ?? VARIANTS.unknown;
  const text = label ?? status;

  return (
    <span
      style={{
        backgroundColor: style.bg,
        color: style.color,
        borderRadius: "4px",
        padding: "2px 10px",
        fontSize: "10px",
        fontWeight: 500,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        display: "inline-flex",
        alignItems: "center",
        fontFamily: "DM Sans, sans-serif",
      }}
    >
      {text}
    </span>
  );
}
