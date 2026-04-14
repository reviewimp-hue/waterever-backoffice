/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        // Water Ever — Quiet Luxury palette
        "we-pure-white":  "#FFFFFF",
        "we-soft-white":  "#F8F6F3",
        "we-warm-white":  "#F0EDE8",
        "we-light-gray":  "#E8E5E0",
        "we-mid-gray":    "#B0ADA8",
        "we-gray":        "#6B6868",
        "we-charcoal":    "#3A3838",
        "we-black":       "#111110",
        "we-gold":        "#C9A84C",
        "we-gold-light":  "#F5EDD6",
        "we-gold-subtle": "#E8D5A0",
      },
      fontFamily: {
        display: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        serif:   ['"Cormorant Garamond"', 'serif'],
        sans:    ['"DM Sans"', 'sans-serif'],
        mono:    ['"DM Mono"', 'monospace'],
      },
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "1rem" }],
      },
      borderRadius: {
        "sm":    "4px",
        DEFAULT: "4px",
        "md":    "8px",
        "lg":    "8px",
      },
      borderWidth: {
        "3": "3px",
      },
    },
  },
  plugins: [],
};
