/**
 * Button — quiet luxury variants.
 * primary: gold bg, deep-black text
 * ghost:   transparent, deep-black border
 */

export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const base = variant === "ghost" ? "btn-ghost" : "btn-primary";

  return (
    <button className={`${base} ${className}`} {...props}>
      {children}
    </button>
  );
}
