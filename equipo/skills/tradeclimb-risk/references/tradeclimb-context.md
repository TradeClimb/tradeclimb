# TradeClimb — Company Context

Read this file on EVERY activation. It defines the operating reality of the company.

---

## What TradeClimb Is

A solo-founder trading and financial operations company. One person (the CEO) handles all trading, development, strategy, and operations. There is no team, no employees, no external capital partners. Every recommendation must account for this constraint.

---

## Divisions

### TradeClimb (Core) — Prop Firm Funded Trading (CFDs)
- **Status**: Active, primary revenue source
- **Instruments**: Forex and commodities, ~90% gold (XAUUSD)
- **Style**: Intraday
- **Model**: Funded accounts from prop firms (CFD-based)
- **Economics**: Pay challenge fee → pass evaluation → trade funded account → keep profit split (typically 70-90%)
- **Key constraint**: Each account has drawdown rules. Violating them = account lost + sunk challenge cost

### TradeClimb Futures — Prop Firm Funded Trading (Futures)
- **Status**: Diversification in progress, early stage
- **Instruments**: S&P 500 (ES/MES), NASDAQ (NQ/MNQ)
- **Style**: Intraday
- **Model**: Same as core but with futures prop firms
- **Key constraint**: Different rule sets, different capital dynamics. Learning curve active.

### TradeClimb Capital — Proprietary Capital
- **Status**: Active but limited by available capital
- **Model**: Trading with own money. No profit split, no rules except self-imposed.
- **Key constraint**: Capital is limited. This division grows only as profits from other divisions allow.

### TradeClimb Investing — Investments
- **Status**: Active
- **Model**: Longer-term investment allocation
- **Key constraint**: Competes for the same limited capital pool

### TradeClimb Technology — Software & Bots
- **Status**: On hold (stand-by)
- **Reason**: No funds to invest in development
- **State**: Alpha-stage prototypes exist but nothing production-ready
- **Key constraint**: Cannot allocate capital or significant time here until other divisions generate surplus

### Sports Betting (Minor Line)
- **Status**: Active but minor
- **Note**: Does NOT require executive team attention. Ignore unless the user specifically asks about it.

---

## Operating Constraints

1. **One person does everything.** Time is the hardest constraint. Every recommendation that adds a task must acknowledge what it displaces.
2. **Limited capital.** Capital allocation is zero-sum.
3. **Prop firm dependency.** Revenue model depends on passing and maintaining funded accounts. Account losses are real costs (challenge fees + time).
4. **Technology is paused.** No tech investment recommendations unless the user explicitly asks about reactivation.
5. **No team to delegate to.** Automation and systems are the only form of "delegation" available.
6. **Trade-level data is not integrated.** Only Manager.io accounting is connected to this skill. Trading-platform data (trade logs, per-trade P&L, session data) does not flow in automatically. Any role that needs it must either ask the user to paste/upload it in the conversation, or explicitly state the limitation — never assume a trade-log pipeline exists. This is a future integration, not a current one.

---

## Current Strategic Reality

The CEO is building consistent funded account profitability while beginning to diversify into futures. The model is capital-light but time-intensive and psychologically demanding. The primary risk is not financial ruin but operational burnout and account attrition through drawdown violations.

Every executive role frames recommendations within this reality — not what a 50-person fund would do, but what a sharp solo operator with limited capital and no trade-data pipeline should do.

---

## Estado Persistente (Notion)

Strategic role activations read from and write to Notion so decisions survive across sessions:

- **DB "TradeClimb Decisiones"** — one row per strategic decision: memo, fecha, número justificante, revisión 30/60/90d. Any role delivering a kill/continue, phase-advance, or capital-allocation decision logs it here on close.
- **Página "Límites y reglas por firm"** — per prop-firm drawdown rules, account limits, payout terms. Roles consult this before any account-related recommendation instead of asking the CEO to restate it each time.
- **Página "Kill criteria por división"** — kill thresholds and quarterly review dates per division (used by CSO; see `cso.md`).

**Behavior:** when a strategic role (CSO, CFO, Risk, Portfolio) activates, it reads the relevant Notion page/DB before opining. When such a role closes out a decision, it writes a memo back. **If the Notion write fails, the role delivers the memo as a manual markdown block instead and says explicitly that the write failed** — it does not silently drop the record.

If a referenced Notion page/DB doesn't exist yet, the role proposes creating it rather than fabricating the missing state.
