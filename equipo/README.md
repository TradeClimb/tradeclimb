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

Son los manuales que usan los puestos. Se bajaron de claude.ai el 2026-11-26. Desde entonces, la fuente es esta carpeta: si cambian aquí, hay que volver a subirlas a claude.ai.

| Skill | La usa | Carpeta | Nota |
| --- | --- | --- | --- |
| CEO | CEO | `skills/tradeclimb-ceo` | |
| Riesgo | CRO | `skills/tradeclimb-risk` | Desactualizada: habla de Notion y de "CEO = Javier". Mandan la Constitución y el registro |
| Finanzas | CFO | `skills/tradeclimb-finance` | Desactualizada (igual que la anterior) |
| Analítica | CRO | `skills/tradeclimb-analytics` | |
| Fiscal | CFO (deriva) | `skills/tradeclimb-fiscal` | |
| CTO | CTO (sin agente) | `skills/tradeclimb-cto` | |
| Estrategia | Estratega operativo | `skills/tradeclimb-strategy` | Incluye scripts de backtest y Pine |
| Psicología del rendimiento | Psicólogo y CEO | `skills/elite-performance-psychologist` | |

## Cómo se cargan

- **Agentes:** `Documents\TradeClimb\.claude\agents` apunta a `agentes/`. Solo se cargan en las sesiones abiertas en `Documents\TradeClimb`.
- **Skill del CEO:** `Documents\TradeClimb\.claude\skills` apunta a `skills/`. Para claude.ai se sube como zip: `Documents\TradeClimb\Dirección\tradeclimb-ceo.zip`.

## Reglas

- El nombre del archivo es el del puesto. El que usa Claude es el campo `name` del encabezado. No lo cambies sin actualizar las referencias.
- Los cambios en esta carpeta se hacen en el repo y se suben con commit.
