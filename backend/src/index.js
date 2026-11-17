import "dotenv/config";
import express from "express";
import "express-async-errors"; // Express 4 no captura errores de handlers async
import cors from "cors";

import { connectDb } from "./config/db.js";
import { requireAuth } from "./middleware/auth.js";

import propFirms from "./routes/propFirms.js";
import accounts from "./routes/accounts.js";
import trades from "./routes/trades.js";
import movements from "./routes/movements.js";
import stats from "./routes/stats.js";
import accountGroups from "./routes/accountGroups.js";
import rules from "./routes/rules.js";

const app = express();
const PORT = process.env.PORT || 4100;

const origins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origins.length ? origins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, service: "tradeclimb-api", version: "0.1.0" })
);

app.use("/api/prop-firms", requireAuth, propFirms);
app.use("/api/accounts", requireAuth, accounts);
app.use("/api/trades", requireAuth, trades);
app.use("/api/movements", requireAuth, movements);
app.use("/api/stats", requireAuth, stats);
app.use("/api/account-groups", requireAuth, accountGroups);
app.use("/api/rules", requireAuth, rules);

app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada." }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[error]", err);
  res.status(err.status || 500).json({ error: err.message || "Error interno." });
});

connectDb()
  .then(() => app.listen(PORT, () => console.log(`[api] escuchando en http://localhost:${PORT}`)))
  .catch((e) => {
    console.error("[api] no se pudo arrancar:", e.message);
    process.exit(1);
  });
