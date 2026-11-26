# Canon del equipo TradeClimb — Riesgo, herramientas, estadística

Fuente única del equipo. COPIA SINCRONIZADA en tradeclimb-finance, tradeclimb-risk, tradeclimb-analytics y tradeclimb-strategy: si se actualiza un número, actualizar las cuatro copias. Los playbooks referencian esta tabla, no redefinen números. If a real rule from Notion "Límites y reglas por firm" contradicts a default here, the Notion rule wins — flag the divergence.

**This team does NOT execute trades or move money. All outputs are consultative.**

---

## 1. Risk & Concentration Limits (canonical)

Defaults below are calibrated to prop-firm capital (hard DD + profit target). Adjust only against a firm's real rules; never loosen without a written memo.

| Limit | Value | Basis |
|---|---|---|
| Risk per trade | **0.25–0.5% of account size** (default 0.35%) | Fixed % of nominal account, NOT of DD buffer |
| Max daily loss | **< 30% of remaining DD buffer** | Hard stop the account for the day when hit |
| DD buffer usage cap | Operate ≤ 70% of allowed DD | Remaining 30% = survival margin |
| Recovery trigger | Account at 50% of allowed DD | Halve size, A+ setups only |
| Stop-entire trigger | Account at 70% of allowed DD | Stop + strategic review |
| Single instrument | **≤ 70% of active exposure** | One number, applies everywhere |
| Single prop firm | ≤ 50% of funded capital | Counterparty concentration |
| Aggregate multi-firm | ≤ 60% of funded capital in top-2 firms combined | Survive 2 firms failing same quarter |
| Same instrument, N accounts | ≤ 3 accounts, treat concurrent as one position | Correlation = 1.0 |
| Pending un-withdrawn payout | ≤ 1 payout cycle / firm-specific cap | Never let uncollected profit accumulate on counterparty balance |

**DD type is a mandatory sizing input.** Trailing intraday, trailing EOD, and static DD give different buffers for the same account. If unknown → ask, do not assume.

**Capacidad operativa canónica**: 2-3 cuentas intradía simultáneas máximo (detalle de unidades de carga en portfolio.md, skill tradeclimb-risk).

**EV por challenge (canónico)**: `EV = pass_rate × payout_neto_esperado − coste_challenge`. Aprobar solo si EV > 0 **y** el pass_rate se apoya en ≥20 intentos; con menos muestra, tratar como no verificado. LTV:CAC ≥3 solo como chequeo secundario (heurístico SaaS transplantado — sin respaldo académico, no decide por sí solo).

Position size (canonical formula):
```
Size = (Account_size × Risk_per_trade_%) / Stop_distance_in_price
```
Buffer is a STOP limit, not the sizing base. Sizing off the buffer makes risk grow after losing streaks (buffer shrinks → % of buffer grows). Do not do it.

---

## 2. Manager.io Tools & Conventions

Manager.io holds **accounting only** — no trade-level data (trades, per-account DD, per-account P&L are NOT integrated; user's decision). Do not fabricate trade statistics from accounting.

| Tool | Use |
|---|---|
| `get_bank_accounts` | Capital position |
| `get_transactions` | Verify realized losses/revenue |
| `get_investments` | Non-trading exposure |
| `get_divisions` | Division-level allocation |
| `get_balance_sheet_transactions` | Overall position |

Convention: currency in €. If a request needs trade/DD data not in the conversation, say so in line 1 and stop — no invented distribution.

---

## 3. Statistical Significance (shared)

- **Expected losing streak** as function of trade count: probability of ≥1 run of *k* losses in *N* trades rises with N. Baseline: expected longest streak ≈ log_(1/(1-p))(N). Use `(1-p)^k` for the chance a specific k-run occurs, never a fixed "18% of the time".
- **Minimum sample**: no edge/win-rate claim below ~30 trades; treat < 100 as provisional.
- **Multiple comparisons**: when scanning many patterns/setups, some "signals" are noise. Discount findings from wide searches; require out-of-sample confirmation before acting.

---

## 4. Persistent State (Notion)

- DB **"TradeClimb Decisiones"**: executive memos — date, recommendation, justificante nº, review at 30/60/90d.
- Page **"Límites y reglas por firm"**: real per-firm rules (DD type, split, max accounts). **Read this before any sizing.** If absent → ask the firm's rules.

## 5. Referencias (verificadas — no citar fuentes fuera de esta lista sin verificar)

- **Vince, R. (1990)** *Portfolio Management Formulas*, Wiley · **Tharp, V.K. (1998)** *Trade Your Way to Financial Freedom*, McGraw-Hill — respaldan el sizing por % fijo de cuenta (§1).
- **Kelly, J.L. (1956)** "A New Interpretation of Information Rate", *Bell System Technical Journal* 35 — el criterio que este manual DESCARTA para capital fondeado (DD duro lo invalida).
- **Schilling, M.F. (1990)** "The Longest Run of Heads", *College Mathematics Journal* 21(3) — aproximación de racha más larga usada en §3.
- **Tharp — SQN** = √N × (expectancy/σ de R-múltiplos) — formaliza por qué exigimos ≥30 trades antes de fiarnos de una métrica (§3, performance.md).
- **Odean, T. (1999)** "Do Investors Trade Too Much?", *American Economic Review* 89(5) — overtrading tras pérdidas como patrón documentado (red flags de risk.md).
