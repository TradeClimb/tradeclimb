import dns from "node:dns";
import mongoose from "mongoose";

// En este equipo Node ve como DNS 127.0.0.1, que no responde a las consultas SRV de Atlas
// (mongodb+srv). Si el DNS es local, se usan resolvers publicos.
if (dns.getServers().every((s) => s.startsWith("127.") || s === "::1")) dns.setServers(["1.1.1.1", "8.8.8.8"]);

export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta MONGODB_URI en el entorno.");
  mongoose.set("strictQuery", true);
  // La base es siempre tradeclimb, aunque la URI de Atlas no la lleve.
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "tradeclimb" });
  console.log(`[db] conectado a ${mongoose.connection.name}`);
  return mongoose.connection;
}
