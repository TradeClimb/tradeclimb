/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  // Sin preflight: el reset global romperia la app anfitriona (Investments-Manager).
  // La base minima vive en styles/theme.css, colgada de .tc-root.
  corePlugins: { preflight: false },
  // Tonos que se eligen en tiempo de ejecucion (text-${tone}).
  safelist: ["text-pos", "text-neg", "text-warn"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)", surface: "var(--surface)", "surface-2": "var(--surface-2)",
        line: "var(--line)", "line-strong": "var(--line-strong)",
        fg: "var(--fg)", muted: "var(--muted)", faint: "var(--faint)",
        gold: "var(--gold)", futures: "var(--futures)",
        pos: "var(--pos)", neg: "var(--neg)", warn: "var(--warn)",
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "system-ui", "sans-serif"],
        brand: ["Montserrat", "IBM Plex Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};
