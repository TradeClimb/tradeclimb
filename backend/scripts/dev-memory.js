/**
 * Arranca el API contra una MongoDB en memoria con los datos reales cargados.
 * Para desarrollar y probar sin Atlas:  npm run dev:memory
 * Los datos se pierden al pararlo.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server";

const here = path.dirname(fileURLToPath(import.meta.url));
const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongod.getUri("tradeclimb");
process.env.AUTH_DISABLED = "true";

const { connectDb } = await import("../src/config/db.js");
const { migrate } = await import("./migrate.js");
await connectDb();
const fixtures = path.join(here, "..", "test", "fixtures");
const csvs = fs.readdirSync(fixtures).filter((f) => f.endsWith(".csv")).map((f) => path.join(fixtures, f));
console.log("[dev-memory] datos cargados:", await migrate(csvs));

await import("../src/index.js");
