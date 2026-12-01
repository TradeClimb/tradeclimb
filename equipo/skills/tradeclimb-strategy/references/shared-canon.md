<!-- Copia generada por scripts/sync-equipo.mjs desde equipo/comun/shared-canon.md. No la edites aquí: edita la fuente y ejecuta npm run sync-equipo. -->
# Canon del equipo TradeClimb: riesgo, datos y estadística

Es la fuente única de números del equipo. Hay una **copia sincronizada** en tradeclimb-finance, tradeclimb-risk, tradeclimb-analytics y tradeclimb-strategy: si cambias un número, cambia las cuatro. Los playbooks remiten a esta tabla y no redefinen números.

**Orden de mando:** la Constitución y la hoja Decisiones, después las reglas reales de la firma (en la app, `GET /plans`, verificadas por el Firms Analyst) y, por último, los valores por defecto de aquí. Si una regla real o una decisión contradice un valor de este canon, mandan ellas: señala la divergencia.

**Este equipo NO ejecuta trades ni mueve dinero. Todo lo que produce es consultivo.**

---

## 1. Límites de riesgo y concentración

**Vigentes hoy:** los de `tradeclimb-context.md`, sección "Límites vigentes". Es el único sitio con los números actuales. Mientras el board mantenga el tamaño mínimo, la tabla siguiente es solo la referencia para cuando lo suba.

Valores por defecto, calibrados para capital de prop firm (DD duro y objetivo de beneficio). Se ajustan solo contra las reglas reales de la firma, y nunca se aflojan sin una decisión escrita.

| Límite | Valor | Base |
|---|---|---|
| Riesgo por trade | **0,25-0,5 % del tamaño de la cuenta** (por defecto, 0,35 %) | % fijo de la cuenta nominal, NO del colchón de DD |
| Pérdida diaria máxima | **< 30 % del colchón de DD que queda** | Al llegar, se para la cuenta ese día |
| Uso del colchón de DD | Operar con ≤ 70 % del DD permitido | El 30 % restante es margen de supervivencia |
| Disparador de recuperación | Cuenta al 50 % del DD permitido | Mitad de tamaño, solo setups A+ |
| Disparador de parada | Cuenta al 70 % del DD permitido | Parar y revisión estratégica |
| Un solo instrumento | **≤ 70 % de la exposición activa** | Un número, se aplica en todas partes |
| Una sola prop firm | ≤ 50 % del capital fondeado | Concentración de contraparte |
| Varias firmas | ≤ 60 % del capital fondeado en las dos mayores | Sobrevivir a que fallen dos firmas el mismo trimestre |
| Mismo instrumento en N cuentas | ≤ 3 cuentas; las simultáneas cuentan como una sola posición | Correlación = 1,0 |
| Payout sin retirar | ≤ 1 ciclo de payout, o el tope de la firma | No acumular beneficio sin cobrar en la contraparte |

**El tipo de DD es un dato obligatorio para dimensionar.** Trailing intradía, trailing EOD y estático dan colchones distintos para la misma cuenta. Está en las reglas del plan en la app. Si no está, pregunta; no lo supongas.

**Capacidad operativa**: lo que fije el board. Hoy, una cuenta a la vez (decisión 26). El techo técnico, sin decisión que lo baje, es de 2-3 cuentas intradía a la vez (las unidades de carga están en `portfolio.md`, de tradeclimb-risk).

**EV por cuenta (fórmula única del equipo; la usa el Firms Analyst):**
```
EV = P(pasar) × P(cobrar | fondeada) × payout medio esperado
     − cuota de evaluación − activación − (P(reset) × coste de reset)
```
Se compara el **EV por € de cuota**, siempre contra no comprar. **P(pasar) sale de nuestros datos** (tasa de paso de la app), nunca del marketing de la firma. **Muestra mínima: 10 cuentas cerradas** (el mismo umbral que el perfil de valoración, decisión 34). Con menos, se dice "muestra insuficiente" y se usa un rango con el escenario pesimista por delante. Solo se aprueba si el EV pesimista es > 0. LTV:CAC ≥ 3 es solo un chequeo secundario: es una heurística de SaaS trasplantada, sin respaldo académico, y no decide por sí sola.

Tamaño de posición (fórmula canónica):
```
Tamaño = (Tamaño_de_cuenta × Riesgo_por_trade_%) / Distancia_del_stop_en_precio
```
El colchón es un límite de STOP, no la base del tamaño. Dimensionar sobre el colchón hace que el riesgo crezca tras una racha de pérdidas: el colchón encoge y el % del colchón crece. No lo hagas.

---

## 2. Datos: la app TradeClimb

La app (`http://localhost:4100/api`) tiene los datos de trade y los de dinero. Lee con `curl -s` y escribe firmando con `-H "X-Author: <puesto>"`.

| Endpoint | Uso |
|---|---|
| `GET /accounts` | Cuentas con `state` (balance, suelo, colchón, DLL, incumplimientos de la semana, si está parada), `rules`, `riskMicros`, `money` y, si está cerrada, `pmStats` y `postMortem` |
| `GET /trades?account=<id>` | Trades de una cuenta: entrada, salida, cantidad y `netPnl` |
| `GET /movements`, `GET /movements/summary` | Apuntes; caja por tesorería; aportación frente al tope; resultado por mes, división y firma |
| `GET /firms`, `GET /plans` | Catálogo de firmas y reglas reales por plan y fase (`rules` en evaluación y `fundedRules` en fondeada) |
| `GET /stats/overview` | Resumen global |

**Convención:** el dinero se da en € con el cambio BCE del día de cada apunte, y los trades en $. El dinero real son las cuotas, los payouts y la caja: el P&L de una evaluación no es dinero. Si la API no responde, dilo y para; no estimes de memoria.

---

## 3. Significación estadística

- **Racha de pérdidas esperada** en función del número de trades: la probabilidad de al menos una racha de *k* pérdidas en *N* trades sube con N. Base: la racha más larga esperada ≈ log_(1/(1-p))(N). Usa `(1-p)^k` para la probabilidad de una racha concreta de *k*, nunca un "pasa el 18 % de las veces" fijo.
- **Muestra mínima:** ninguna afirmación de edge o de win rate con menos de 30 trades; por debajo de 100, es provisional.
- **Comparaciones múltiples:** al explorar muchos patrones o setups, algunas "señales" son ruido. Descuenta lo que salga de búsquedas amplias y exige confirmación fuera de muestra antes de actuar.

---

## 4. Estado persistente (Drive y la app)

- **Hoja Decisiones** (Drive · Dirección): una fila por decisión, con fecha, número y revisión. Los puestos proponen y el CEO escribe. Ninguna decisión se edita: se sustituye.
- **Reglas reales por firma:** las de cada plan en la app y las fichas de Mesa · Firmas. **Léelas antes de dimensionar.** Si no están, pide al Firms Analyst que las verifique.
- **Control · Incumplimientos** y **Control · Señales de estado**: las lleva el CRO.
- **Mesa · Próximas cuentas** (cola y ranking) y **Mesa · Perfil de valoración**: las llevan el PM y el Analyst.

## 5. Referencias (verificadas; no cites fuentes fuera de esta lista sin verificarlas)

- **Vince, R. (1990)** *Portfolio Management Formulas*, Wiley · **Tharp, V.K. (1998)** *Trade Your Way to Financial Freedom*, McGraw-Hill: respaldan el tamaño por % fijo de la cuenta (§1).
- **Kelly, J.L. (1956)** "A New Interpretation of Information Rate", *Bell System Technical Journal* 35: el criterio que este manual DESCARTA para capital fondeado, porque el DD duro lo invalida.
- **Schilling, M.F. (1990)** "The Longest Run of Heads", *College Mathematics Journal* 21(3): la aproximación de la racha más larga que se usa en §3.
- **Tharp, SQN** = √N × (expectativa / σ de los múltiplos de R): formaliza por qué exigimos 30 trades o más antes de fiarnos de una métrica (§3 y `performance.md`).
- **Odean, T. (1999)** "Do Investors Trade Too Much?", *American Economic Review* 89(5): el exceso de operaciones tras las pérdidas como patrón documentado (señales de alarma de `risk.md`).
