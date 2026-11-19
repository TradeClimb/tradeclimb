/**
 * Deja lista la base de datos de MONGODB_URI (backend/.env): crea colecciones e indices
 * y carga los datos reales (firma, plan, cuentas, cuotas y trades de los CSV de Tradovate).
 * Idempotente: se puede ejecutar varias veces.
 *
 *   npm --prefix backend run init-db
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDb } from "../src/config/db.js";
import Firm from "../src/models/Firm.js";
import Plan from "../src/models/Plan.js";
import Account from "../src/models/Account.js";
import Trade from "../src/models/Trade.js";
import Movement from "../src/models/Movement.js";
import SyncRun from "../src/models/SyncRun.js";
import { migrate } from "./migrate.js";

await connectDb();
for (const m of [Firm, Plan, Account, Trade, Movement, SyncRun]) {
  await m.createCollection().catch(() => {});
  await m.syncIndexes();
  console.log(`[init-db] ${m.collection.name}: indices al dia`);
}

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "test", "fixtures");
const csvs = fs.readdirSync(fixtures).filter((f) => f.endsWith(".csv")).map((f) => path.join(fixtures, f));
console.log("[init-db] datos:", await migrate(csvs));
await mongoose.disconnect();
