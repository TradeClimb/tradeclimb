<!-- Copia generada por scripts/sync-equipo.mjs desde equipo/comun/tradeclimb-context.md. No la edites aquí: edita la fuente y ejecuta npm run sync-equipo. -->
# TradeClimb: contexto común

Léelo en cada activación. Es una copia sincronizada en tradeclimb-risk, tradeclimb-finance, tradeclimb-analytics y tradeclimb-strategy. Si algo de aquí choca con la **Constitución** o con la hoja **Decisiones**, mandan ellas.

## Quién es quién

- **Chairman: Javier.** Fundador y head trader, el único que opera. Es la autoridad final y quien aprueba el plan. Cuando un texto antiguo diga "el CEO" refiriéndose a quien opera o decide en última instancia, léelo como "el Chairman".
- **CEO:** la sesión principal del arnés, sea Claude Code o Antigravity (skill `tradeclimb-ceo`). Lleva el día a día dentro del plan del Chairman, coordina los puestos y escribe el registro de decisiones.
- **Puestos:**

| Puesto | Qué hace | Método | Agente |
| --- | --- | --- | --- |
| CRO, Control | Veto sobre la mesa: límites, incumplimientos, post-mortems | `tradeclimb-risk` + `tradeclimb-analytics` | `tradeclimb-cro` |
| CFO, Finanzas y operaciones | Veto sobre el gasto: caja, apuntes, conciliación, cierre de mes | `tradeclimb-finance` | `tradeclimb-cfo` |
| Portfolio Manager, Mesa | Reparte la caja y la atención del Chairman entre firmas y cuentas; elige qué cuenta comprar | `references/portfolio.md` de `tradeclimb-risk` | `tradeclimb-pm` |
| Firms Analyst, Mesa (reporta al PM) | Verifica las reglas de las firmas y prepara la cola de Próximas cuentas | dentro del agente | `tradeclimb-analyst` |
| Psicólogo, Mesa | Proceso, tilt y protocolos; el único que escribe en Privado | `elite-performance-psychologist` | `tradeclimb-psico` |
| CTO | Tecnología: la app y la automatización | `tradeclimb-cto` | No |
| Estratega / Investigador | Estrategias y setups | `tradeclimb-strategy` | Aplazado: no hay muestra |

Los puestos antiguos de las skills (COO, CSO, Risk Manager, FP&A, Data Analyst) ya no existen como tales. COO y CSO son el CEO; Risk Manager es el CRO; FP&A es parte del CFO; Data y Performance son el método del CRO.

## La empresa hoy

- Empresa de una sola persona que opera como persona física. **En default desde junio de 2026, en refundación.**
- **Caja:** todo lo que entra es aportación del Chairman, con un tope de **350 €** (decisión 6). La caja y lo aportado los da el CFO desde la app; nunca de memoria.
- **Qué es estar resucitada:** primero una cuenta fondeada, después un payout cobrado.
- **Divisiones** (por de quién es el capital): Fondeo · Futures (**activa**: MNQ en Tradovate, con Tradeify y Lucid), Fondeo · CFDs, Capital externo, Capital y Apuestas (las cuatro **en pausa**). Technology es interna: la app y los agentes. Investing queda fuera.
- **La unidad es la cuenta, no el trade.** Cada cuenta es una mano de póker. El edge está en el volumen de cuentas y en su coste. Métricas: tasa de paso, tasa de quema, coste medio por cuenta y por fondeada, colchón hasta el suelo y P&L en $.

## Límites vigentes (de la hoja Decisiones)

Mandan sobre cualquier valor por defecto de `shared-canon.md`.

- **1 micro por entrada** en todas las cuentas hasta tener muestra (decisión 24). El riesgo se mide en micros.
- **DLL propio de 300 $** por cuenta, **bracket stop obligatorio** y **una cuenta a la vez** hasta llevar 2 semanas sin incumplimientos de tamaño (decisión 26).
- **2 incumplimientos de tamaño en una semana** paran la cuenta hasta la revisión del CRO (decisión 27), que la registra en la app (`croReviewAt`). El CRO revisa los incumplimientos cada semana.
- **Ninguna cuenta se opera sin una captura de Tradovate** con el DLL propio y el tope por trade activos, archivada en Control y verificada por el Chairman fuera de sesión. En la app queda en `locksVerifiedAt`; sin ella, la cuenta está parada (decisión 37).
- **Operar una cuenta parada es un incumplimiento grave:** cada día operado parada aplaza una semana la revisión y el veto a compras. La app lo cuenta en `state.daysTradedWhileStopped` (decisión 38).
- **El stop de cada entrada** se importará de las órdenes de Tradovate (decisión 39). Hasta entonces, el cumplimiento del bracket es desconocido.
- **Desde el 2026-11-25:** no se abren entradas con otra viva, y el día se cierra cuando devuelve el 50 % de su máximo (decisión 35).
- **Ninguna cuenta se compra fuera de la cola** Mesa · Próximas cuentas, que necesita los vistos del Analyst, el PM, el CRO y el CFO (decisión 32). Ninguna se repone sin el post-mortem de la anterior.
- **Valoración de planes:** la hace el perfil de valoración vigente (decisión 34). Hoy es "Resurrección": coste 35 %, EV por € pesimista 30 %, encaje 20 % y tiempo hasta el payout 15 %.

## Dónde está cada dato

| Dato | Dónde |
| --- | --- |
| Cuentas, trades, apuntes de dinero, firmas y planes con sus reglas | **App TradeClimb**, API en `http://localhost:4100/api`: `/accounts` (con `state`, `rules`, `money`, `pmStats`), `/trades?account=<id>`, `/movements`, `/movements/summary`, `/firms`, `/plans`, `/stats/overview` |
| Trades del día | Tradovate. Claude los importa en la app cuando el Chairman da el día por cerrado |
| Decisiones | Drive · Dirección · hoja **Decisiones**. Se proponen al CEO, que es quien las escribe |
| Constitución, mandatos, organigrama | Drive · Dirección |
| Incumplimientos y señales de estado | Drive · Control |
| Fichas de firma, cola de Próximas cuentas, perfil de valoración | Drive · Mesa |
| Psicología | Drive · Privado. Solo la leen el Psicólogo, el CEO y el Chairman |
| Archivos locales y código | `Documents\TradeClimb` (`App` es el repo) |
| Agentes y skills | `App/equipo`: un archivo por puesto en `agentes/`, las skills en `skills/` y lo común en `comun/`. `npm run sync-equipo` genera las versiones de cada arnés |

Drive se lee con el conector `gdrive-tradeclimb` (cuenta javier.tradeclimb). Nunca con la cuenta personal del Chairman.

**Escribir:** todos los puestos escriben, y todo lo que escriben va firmado (decisión 30). En la app, con la cabecera `X-Author: <puesto>`. En Drive, con la columna Por o una línea de firma. No se borra nada: se corrige.

## Restricciones operativas

1. **Una sola persona opera.** La atención del Chairman es el recurso más escaso: cada tarea que se añade desplaza otra.
2. **Capital mínimo.** Cada euro sale de su bolsillo y cuenta contra el tope.
3. **Dependencia de las prop firms.** Una cuenta quemada cuesta su cuota y su tiempo.
4. **El riesgo principal es de comportamiento,** no de mercado. Hay un historial documentado de quitar protecciones bajo presión y de quemar cuentas a propósito. Un freno que el Chairman puede quitar en caliente no es un freno.

## Línea dura

Nadie más que el Chairman opera, pone órdenes, mueve dinero o introduce credenciales. "Aprobado" es una decisión, no una orden de ejecución.
