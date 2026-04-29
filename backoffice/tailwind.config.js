/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "we-black":      "#1A1A1A",
        "we-charcoal":   "#3A3838",
        "we-gold":       "#C9A84C",
        "we-gray":       "#6B6867",
        "we-mid-gray":   "#B0ADA8",
        "we-light-gray": "#E8E5E0",
        "we-soft-white": "#F0EDE8",
        "we-warm-white": "#F7F5F2",
        "we-pure-white": "#FFFFFF",
      },
      fontFamily: {
        sans: ["DM Sans", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "1rem" }],
      },
    },
  },
  plugins: [],
};
