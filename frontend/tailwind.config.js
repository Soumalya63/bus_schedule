/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        transit: {
          bg: "#FFFFFF",
          panel: "#F8FAFC",
          panel2: "#F1F5F9",
          line: "#E2E8F0",
          text: "#0F172A",
          muted: "#64748B",
          yellow: "#D97706",
          blue: "#0057B7",
          magenta: "#D6006C",
          green: "#059669",
          violet: "#7C3AED",
          pink: "#E11D48",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        glow: "0 10px 30px -10px rgba(15, 23, 42, 0.12)",
      },
    },
  },
  plugins: [],
};
