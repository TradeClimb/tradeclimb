# Equipo de TradeClimb

Aquí está la definición de cada puesto que hace Claude. Esta carpeta es la fuente: Claude Code la carga desde `Documents\TradeClimb\.claude`, que apunta aquí.

| Puesto | Departamento | Reporta a | Archivo | Tipo | Nombre interno |
| --- | --- | --- | --- | --- | --- |
| Chairman | Dirección | — | — | Javier | — |
| CEO | Dirección | Chairman | `skills/tradeclimb-ceo/SKILL.md` | Skill (la sesión principal) | `tradeclimb-ceo` |
| CRO | Control | CEO (con veto) | `agentes/CRO.md` | Agente | `tradeclimb-cro` |
| CFO | Finanzas y operaciones | CEO (con veto de gasto) | `agentes/CFO.md` | Agente | `tradeclimb-cfo` |
| Portfolio Manager | Mesa | CEO | `agentes/Portfolio Manager.md` | Agente | `tradeclimb-pm` |
| Firms Analyst | Mesa | Portfolio Manager | `agentes/Firms Analyst.md` | Agente | `tradeclimb-analyst` |
| Psicólogo | Mesa | CEO | `agentes/Psicólogo.md` | Agente | `tradeclimb-psico` |

## Skills de método

Son los manuales que usan los puestos. Se bajaron de claude.ai y se actualizaron el 2026-11-26: Chairman y CEO separados, la app y Drive en lugar de Notion y Manager.io, los límites de las decisiones vigentes y los puestos actuales. **La fuente es esta carpeta.** Si cambian aquí, hay que volver a subirlas a claude.ai (los zips están en `Documents\TradeClimb\Dirección\Skills`).

| Skill | La usa | Carpeta | Nota |
| --- | --- | --- | --- |
| CEO | CEO | `skills/tradeclimb-ceo` | |
| Riesgo y cartera | CRO (riesgo) y Portfolio Manager (cartera) | `skills/tradeclimb-risk` | |
| Finanzas | CFO (incluye FP&A) | `skills/tradeclimb-finance` | |
| Analítica | CRO | `skills/tradeclimb-analytics` | |
| Fiscal | CFO (deriva) | `skills/tradeclimb-fiscal` | |
| CTO | CTO (sin agente) | `skills/tradeclimb-cto` | |
| Estrategia | Estratega e Investigador (aplazados) | `skills/tradeclimb-strategy` | Incluye scripts de backtest y Pine |
| Psicología del rendimiento | Psicólogo y CEO | `skills/elite-performance-psychologist` | Genérica, sin cambios |

`references/tradeclimb-context.md` y `references/shared-canon.md` son **copias sincronizadas** en risk, finance, analytics y strategy: si cambias una, cambia las cuatro.

## Cómo se cargan

- **Agentes:** `Documents\TradeClimb\.claude\agents` apunta a `agentes/`. Solo se cargan en las sesiones abiertas en `Documents\TradeClimb`.
- **Skills:** `Documents\TradeClimb\.claude\skills` apunta a `skills/`. Para claude.ai se suben como zip, desde `Documents\TradeClimb\Dirección\Skills`.

## Reglas

- El nombre del archivo es el del puesto. El que usa Claude es el campo `name` del encabezado. No lo cambies sin actualizar las referencias.
- Los cambios en esta carpeta se hacen en el repo y se suben con commit.
