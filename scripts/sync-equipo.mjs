#!/usr/bin/env node
/**
 * Sincroniza el equipo de TradeClimb desde sus fuentes únicas.
 *
 *   node scripts/sync-equipo.mjs            sincroniza y genera
 *   node scripts/sync-equipo.mjs --check    solo comprueba que las copias están al día (sale con 1 si no)
 *   node scripts/sync-equipo.mjs --zips <dir>   además genera los zips de las skills para claude.ai
 *
 * Fuentes: equipo/comun/*.md (contexto común y canon) y equipo/agentes/*.md (un puesto por archivo,
 * neutro respecto al arnés). Genera:
 *   - las copias de equipo/comun en skills/<skill>/references/ (las skills que las usan);
 *   - equipo/arneses/claude-code/agents/<name>.md  (encabezado de Claude Code + cuerpo);
 *   - equipo/arneses/antigravity/agents/<name>.md  (encabezado de Antigravity + equivalencias + cuerpo).
 * Sin dependencias.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EQ = path.join(ROOT, "equipo");
const COMUN = path.join(EQ, "comun");
const SKILLS = path.join(EQ, "skills");
const AGENTES = path.join(EQ, "agentes");
const ARNESES = path.join(EQ, "arneses");
const TOOLS = JSON.parse(fs.readFileSync(path.join(ARNESES, "herramientas.json"), "utf8"));

/** Qué archivos comunes lleva cada skill. */
const COPIAS = {
  "tradeclimb-context.md": ["tradeclimb-ceo", "tradeclimb-risk", "tradeclimb-finance", "tradeclimb-analytics", "tradeclimb-strategy", "tradeclimb-cto", "tradeclimb-fiscal"],
  "shared-canon.md": ["tradeclimb-risk", "tradeclimb-finance", "tradeclimb-analytics", "tradeclimb-strategy"],
};
const AVISO = (f) => `<!-- Copia generada por scripts/sync-equipo.mjs desde equipo/comun/${f}. No la edites aquí: edita la fuente y ejecuta npm run sync-equipo. -->\n`;

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const zipsDir = args.includes("--zips") ? path.resolve(args[args.indexOf("--zips") + 1]) : null;
const lf = (t) => t.replace(/\r\n/g, "\n");
let desfasados = 0;

function escribir(destino, contenido) {
  const actual = fs.existsSync(destino) ? lf(fs.readFileSync(destino, "utf8")) : null;
  if (actual === contenido) return;
  if (CHECK) { console.log("desfasado:", path.relative(ROOT, destino)); desfasados++; return; }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, contenido);
  console.log("escrito:", path.relative(ROOT, destino));
}

// 1. Copias de equipo/comun en las skills.
for (const [archivo, skills] of Object.entries(COPIAS)) {
  const fuente = AVISO(archivo) + lf(fs.readFileSync(path.join(COMUN, archivo), "utf8"));
  for (const s of skills) escribir(path.join(SKILLS, s, "references", archivo), fuente);
}

// 2. Agentes por arnés.
function parsear(texto) {
  const m = lf(texto).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error("Agente sin encabezado");
  const meta = {};
  for (const linea of m[1].split("\n")) {
    const i = linea.indexOf(":");
    if (i < 0) continue;
    const k = linea.slice(0, i).trim();
    let v = linea.slice(i + 1).trim();
    if (v.startsWith("[")) v = v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean);
    meta[k] = v;
  }
  return { meta, cuerpo: m[2].replace(/^\n+/, "") };
}
const traducir = (arnes, ids) => [...new Set([...TOOLS._base[arnes], ...ids.flatMap((id) => {
  if (!TOOLS[id]) throw new Error(`Herramienta desconocida: ${id}`);
  return TOOLS[id][arnes];
})])];

const EQUIVALENCIAS = `## Equivalencias en Antigravity

- **Leer archivos** → \`read_file\`. **Comandos** (por ejemplo, \`curl -s\` a la API de la app) → \`run_command\`. **Web** → \`search_web\`, solo si este puesto la tiene.
- **Cargar una skill** → si el plugin \`tradeclimb\` no la ha cargado ya, lee con \`read_file\` su \`SKILL.md\` y las referencias que necesites: están en la carpeta \`skills/\` del plugin, que apunta a \`App/equipo/skills\`.
- **Drive y Gmail** → las herramientas del servidor MCP \`gdrive-tradeclimb\` del plugin.

---

`;

const vistos = { "claude-code": new Set(), antigravity: new Set() };
for (const f of fs.readdirSync(AGENTES).filter((f) => f.endsWith(".md"))) {
  const { meta, cuerpo } = parsear(fs.readFileSync(path.join(AGENTES, f), "utf8"));
  const ids = meta.herramientas ?? [];
  const desc = String(meta.description);

  const cc = traducir("claude-code", ids);
  escribir(
    path.join(ARNESES, "claude-code", "agents", `${meta.name}.md`),
    `---\nname: ${meta.name}\ndescription: ${desc}\ntools: ${cc.join(", ")}\nmodel: inherit\n---\n\n<!-- Generado por scripts/sync-equipo.mjs desde equipo/agentes/${f}. No lo edites aquí. -->\n\n${cuerpo}`
  );
  vistos["claude-code"].add(`${meta.name}.md`);

  const ag = traducir("antigravity", ids);
  escribir(
    path.join(ARNESES, "antigravity", "agents", `${meta.name}.md`),
    `---\nname: ${meta.name}\ndescription: ${desc}\nsubagent: true\nmainAgent: false\ntools: [${ag.join(", ")}]\n---\n\n<!-- Generado por scripts/sync-equipo.mjs desde equipo/agentes/${f}. No lo edites aquí. -->\n\n${EQUIVALENCIAS}${cuerpo}`
  );
  vistos.antigravity.add(`${meta.name}.md`);
}
// Quitar agentes generados que ya no tienen fuente.
for (const [arnes, set] of Object.entries(vistos)) {
  const dir = path.join(ARNESES, arnes, "agents");
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (!set.has(f)) {
    if (CHECK) { console.log("sobra:", path.join(arnes, f)); desfasados++; } else { fs.unlinkSync(path.join(dir, f)); console.log("borrado:", path.join(arnes, f)); }
  }
}

// 3. Zips para claude.ai.
if (zipsDir && !CHECK) {
  fs.mkdirSync(zipsDir, { recursive: true });
  for (const s of fs.readdirSync(SKILLS)) {
    const zip = path.join(zipsDir, `${s}.zip`);
    if (process.platform === "win32") {
      execFileSync("powershell", ["-NoProfile", "-Command", `Compress-Archive -Path '${path.join(SKILLS, s)}' -DestinationPath '${zip}' -Force`]);
    } else {
      execFileSync("zip", ["-qr", zip, s], { cwd: SKILLS });
    }
    console.log("zip:", zip);
  }
}

if (CHECK) {
  console.log(desfasados ? `${desfasados} archivo(s) desfasados: ejecuta npm run sync-equipo` : "Equipo sincronizado.");
  process.exit(desfasados ? 1 : 0);
}
