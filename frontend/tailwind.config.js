/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  // Sin preflight: el reset global romperia la app anfitriona (Investments-Manager).
  // La base minima vive en styles/theme.css, colgada de .tc-root.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        line: "var(--line)",
        fg: "var(--fg)",
        muted: "var(--muted)",
        accent: "var(--accent)",
        "accent-ink": "var(--accent-ink)",
        pos: "var(--pos)",
        neg: "var(--neg)",
        warn: "var(--warn)",
        "pos-bg": "var(--pos-bg)",
        "neg-bg": "var(--neg-bg)",
        "warn-bg": "var(--warn-bg)",
      },
      fontFamily: {
        sans: ["Instrument Sans", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
