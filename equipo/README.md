# Equipo de TradeClimb

Aquí está la definición de cada puesto del equipo de IA de TradeClimb. **Es independiente del arnés:** la misma fuente sirve a Claude Code, a Antigravity y a claude.ai. Cada arnés recibe una versión generada por `npm run sync-equipo`.

| Puesto | Departamento | Reporta a | Fuente | Tipo | Nombre interno |
| --- | --- | --- | --- | --- | --- |
| Chairman | Dirección | — | — | Javier | — |
| CEO | Dirección | Chairman | `skills/tradeclimb-ceo/` | Skill (la sesión principal del arnés) | `tradeclimb-ceo` |
| CRO | Control | CEO (con veto) | `agentes/CRO.md` | Agente | `tradeclimb-cro` |
| CFO | Finanzas y operaciones | CEO (con veto de gasto) | `agentes/CFO.md` | Agente | `tradeclimb-cfo` |
| Portfolio Manager | Mesa | CEO | `agentes/Portfolio Manager.md` | Agente | `tradeclimb-pm` |
| Firms Analyst | Mesa | Portfolio Manager | `agentes/Firms Analyst.md` | Agente | `tradeclimb-analyst` |
| Psicólogo | Mesa | CEO | `agentes/Psicólogo.md` | Agente | `tradeclimb-psico` |

## Estructura

```
equipo/
  comun/           fuente única del contexto común y del canon (tradeclimb-context.md, shared-canon.md)
  agentes/         un archivo por puesto, neutro: encabezado con name, description y herramientas
  skills/          las skills de método (formato SKILL.md, que leen los dos arneses)
  arneses/
    herramientas.json   traducción de las herramientas neutras a cada arnés
    claude-code/agents/ GENERADO: agentes con el encabezado de Claude Code
    antigravity/agents/ GENERADO: agentes con el encabezado de Antigravity
```

- **Herramientas neutras** del campo `herramientas` de cada agente: `leer`, `shell`, `web`, `skills`, `drive` y `gmail`. `arneses/herramientas.json` dice a qué herramientas concretas corresponden en cada arnés.
- **Los números vigentes** (tope de aportación, límites de riesgo…) están **solo** en `comun/tradeclimb-context.md`. Los agentes y las skills se remiten a él y a la hoja Decisiones.

## Flujo de trabajo

1. **Se edita solo la fuente:** `comun/`, `agentes/` o `skills/`. Nunca las copias generadas: las copias de `comun` dentro de las skills y `arneses/*/agents` llevan un aviso.
2. **Se ejecuta `npm run sync-equipo`** (desde `App`). Copia `comun/` en las skills que lo usan y regenera los agentes de cada arnés.
   - `npm run check-equipo` comprueba que todo esté sincronizado sin escribir nada (sale con 1 si no).
   - `node scripts/sync-equipo.mjs --zips "../Dirección/Skills"` genera además los zips para subir a claude.ai.
3. **Commit y push.**

## Cómo lo carga cada arnés

| Arnés | Agentes | Skills | Conector de Drive/Gmail |
| --- | --- | --- | --- |
| **Claude Code** | `Documents\TradeClimb\.claude\agents` → enlace a `arneses/claude-code/agents` | `Documents\TradeClimb\.claude\skills` → enlace a `skills/` | MCP `gdrive-tradeclimb` |
| **Antigravity** | Plugin `tradeclimb` (`~/.gemini/config/plugins/tradeclimb`): `agents/` → enlace a `arneses/antigravity/agents` | `skills/` del plugin → enlace a `skills/` | `mcp_config.json` del plugin (`gdrive-tradeclimb`) |
| **claude.ai** | — | Zips subidos a mano | Conector de la cuenta |

- **Claude Code** carga los agentes solo en las sesiones abiertas en `Documents\TradeClimb`.
- **Los enlaces son junctions de Windows,** así que no hace falta copiar nada al cambiar la fuente. Basta con regenerar.

## Reglas

- **El nombre del archivo es el del puesto.** El que usa cada arnés es el campo `name` del encabezado; no lo cambies sin actualizar las referencias.
- **Nada específico de un arnés va en la fuente.** Las particularidades (nombres de herramientas, campos del encabezado) se resuelven en `scripts/sync-equipo.mjs` y `arneses/herramientas.json`.
- **Los cambios se hacen en el repo** y se suben con commit.
