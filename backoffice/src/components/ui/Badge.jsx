const STATUS_STYLES = {
  success:   { bg: "#F0F7F0", color: "#3A7A3A" },
  warning:   { bg: "#F5EDD6", color: "#8A6820" },
  error:     { bg: "#F5F0F0", color: "#8A3030" },
  pending:   { bg: "#E8EFF6", color: "#2C5F7A" },
  active:    { bg: "#F0F7F0", color: "#3A7A3A" },
  inactive:  { bg: "#F5F0F0", color: "#8A3030" },
  contacted: { bg: "#E8EFF6", color: "#2C5F7A" },
};

export default function Badge({ status = "pending", label }) {
  const style = STATUS_STYLES[status] ?? { bg: "#F0EDE8", color: "#6B6867" };
  return (
    <span
      className="inline-block font-sans text-2xs uppercase tracking-widest px-2.5 py-1 rounded"
      style={{ background: style.bg, color: style.color, fontSize: 10, letterSpacing: "0.08em" }}
    >
      {label ?? status}
    </span>
  );
}
