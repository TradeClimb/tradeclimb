import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    // Suelto en "/"; embebido en Investments-Manager, en lo que diga VITE_BASENAME.
    base: env.VITE_BASENAME ? `${env.VITE_BASENAME.replace(/\/$/, "")}/` : "/",
    plugins: [
      react(),
      VitePWA({
        registerType: "autoUpdate",
        manifest: {
          name: "TradeClimb",
          short_name: "TradeClimb",
          description: "Diario de trading, cuentas de prop firm y riesgo",
          theme_color: "#0d0c0a",
          background_color: "#0d0c0a",
          display: "standalone",
          icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
        },
      }),
    ],
    server: {
      port: 5175,
      strictPort: true,
      proxy: { "/api": env.VITE_API_PROXY || "http://localhost:4100" },
    },
  };
});
