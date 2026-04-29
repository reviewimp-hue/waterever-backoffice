export default function Button({ children, variant = "primary", onClick, disabled, className = "" }) {
  const base = "inline-flex items-center gap-2 font-sans font-medium text-sm tracking-wide transition-colors duration-150 focus:outline-none";
  const styles = {
    primary: "bg-we-gold text-we-black border border-we-gold hover:bg-we-charcoal hover:border-we-charcoal hover:text-we-soft-white px-5 py-2",
    ghost:   "bg-transparent text-we-black border border-we-black hover:bg-we-warm-white px-5 py-2",
    subtle:  "bg-transparent text-we-gray border border-we-light-gray hover:bg-we-soft-white px-4 py-2",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${styles[variant] ?? styles.primary} ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
      style={{ borderRadius: 4 }}
    >
      {children}
    </button>
  );
}
