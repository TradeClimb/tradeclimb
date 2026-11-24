# Esquema de datos

Base de datos: `tradeclimb` (MongoDB). Estado: **implementado** (2026-11-19).

La app gira en torno a Claude (decisión 22): guarda solo números con los que se calcula. Lo escrito
(límites propios, diario, fichas de firma, códigos) vive en Drive. Los datos los mete Claude; el CEO consulta.

## Principios

1. Todo documento lleva `userId` y toda consulta filtra por él.
2. Fechas en UTC; el día de trading se calcula en hora de Madrid (`lib/time.js`).
3. Se guarda lo que pasó; lo derivado (saldo, suelo, DLL restante, avance) se calcula.
4. Importes en la moneda de la cuenta, con `currency` explícito.

## Colecciones

```
firms ──< plans ──< accounts ──< trades
  │                    ├──< syncRuns
  └──────< movements >─┘
```

| Colección | Campos | Notas |
|---|---|---|
| `firms` | `name`, `code` (LUC…), `platform`, `commissionPerContract` | Único por `name` |
| `plans` | `firm`, `name` (Flex 25K), `assetClass`, `startBalance`, `price`, `rules` | `rules` es un objeto plano con los nombres de `lib/rules.js` |
| `accounts` | `firm`, `plan`, `externalAccountNumber` (el vigente), `numbers[]` (historial: evaluación, fondeada, nuevos tras payout; `{number, phase, startBalance, from}`), `code`, `phase`, `status`, `initialBalance`, `currency`, `riskMicros`, `openedAt`, `closedAt`, `previousAccount`, `ruleOverrides` | La unidad de la mesa. Reglas efectivas = `plan.rules` + `ruleOverrides` |
| `trades` | `account`, `symbol`, `direction`, `qty`, precios y horas de entrada y salida, `grossPnl`, `commission`, `netPnl`, `setup`, `tags`, `initialStopPts`, `rMultiple`, `source`, `dedupeKey` | Sin relato: notas y emoción van a Drive |
| `movements` | `code`, `date`, `type`, `segment`, `firm`, `account`, `amount`, `currency`, `fxRate`, `treasury`, `toTreasury`, `toAmount`, `toCurrency`, `note` | Catálogo de tipos y segmentos: Drive, `Finanzas/Códigos de referencia` |
| `syncRuns` | `account`, `at`, `rows`, `imported`, `skipped`, `platformTotal`, `reconciled`, `error` | Una por importación de trades |

## Índices

| Colección | Índice |
|---|---|
| `firms` | `{userId, name}` único |
| `plans` | `{userId, firm, name}` único |
| `accounts` | `{userId, externalAccountNumber}` único |
| `trades` | `{userId, dedupeKey}` único |
| `movements` | `{userId, code}` único |
| `syncRuns` | `{userId, account, at}` |

## API

Lectura: `/api/accounts` (con estado, recorrido y dinero) · `/api/accounts/summary` · `/api/trades` ·
`/api/movements` (`/summary`, `/ledger.csv`) · `/api/stats/overview` · `/api/firms` · `/api/plans` · `/api/sync-runs`.

Escritura (la usa Claude): `POST /api/trades/import-paste` (deja un `syncRun`; con `platformTotal` concilia),
`POST /api/movements`, `POST/PUT /api/accounts`.
