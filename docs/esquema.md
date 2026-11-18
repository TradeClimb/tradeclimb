# Esquema de datos (propuesta)

Base de datos: `tradeclimb`, separada de Investments-Manager (ver `arquitectura.md`).
Estado: **propuesta para revisar**, recortada por la decisión 22 (Drive, `Dirección/Decisiones`): la app guarda
solo cuentas, trades y movimientos; lo escrito (límites propios, diario, fichas, códigos) vive en Drive y los
datos los mete Claude. Por eso salen de la propuesta `sessions` y `personalLimits`, y `trades` pierde notas y
emoción. `movements` ya está implementado (decisión 23).

## Principios

1. **Todo documento lleva `userId`** (el `sub` del JWT de Investments-Manager) y toda consulta filtra por él.
2. **Fechas en UTC** (`Date`) y, donde se agrupa por día, además `tradingDay: "YYYY-MM-DD"`
   en hora de Madrid. Así el día de trading no depende de la zona horaria del servidor.
3. **Se guarda lo que pasó; lo derivado se calcula.** El saldo, el suelo, el DLL restante,
   p y b no se guardan: salen de los trades y las reglas. Excepción: `netPnl`, `rMultiple` y
   `tradingDay` en cada trade, porque se usan para filtrar y agrupar.
4. **Importes en la moneda de la cuenta** (USD en futuros), con `currency` explícito.
5. **Nombres de colección explícitos**, en inglés y plural (`trades`, no `propfirms`).

## Colecciones

```
firms ──< plans ──< accounts ──< trades
  │                    │  └──< sessions (diario y motivos de breach, por cuenta y día)
  └──────< movements >─┘
                       accounts ──< syncRuns
```

### `firms` — prop firms y brokers

| Campo | Tipo | Notas |
|---|---|---|
| `name` | string, único por usuario | "Lucid", "Tradeify" |
| `platform` | enum `tradovate`, `rithmic`, `ninjatrader`, `mt5`, `otra` | De dónde se sincronizan sus cuentas |
| `commissionPerContract` | number | Ida y vuelta, en USD. Lucid: 1 |
| `notes` | string | |

### `plans` — cada producto de una firma, con sus reglas

Las reglas dependen del producto, no de la firma: una LucidFlex 25K y una 50K tienen
objetivo y drawdown distintos. Cada plan lleva sus reglas dentro.

| Campo | Tipo | Notas |
|---|---|---|
| `firm` | ref `firms` | |
| `name` | string | "Flex 25K" |
| `assetClass` | enum `futures`, `cfd` | |
| `startBalance` | number | 25000 |
| `price` | number | Precio de lista de la evaluación: 65 |
| `phases` | [`evaluation`, `funded`] o [`phase_1`, `phase_2`, `funded`] | Orden del recorrido |
| `rules.evaluation` | objeto de reglas (abajo) | Reglas en evaluación |
| `rules.funded` | objeto de reglas | Reglas en fondeada (suelen cambiar: sin consistencia, con cobros) |
| `sourceUrl`, `checkedAt` | string, Date | De dónde salen las reglas y cuándo se comprobaron |

Objeto de reglas (todos opcionales):

```js
{
  maxDrawdown: 1000,          // $
  drawdownType: "trailing_eod", // trailing_eod | trailing_intraday | static
  floorLock: 25100,           // saldo en el que el suelo deja de subir
  profitTarget: 1250,         // $ sobre el saldo inicial
  consistency: 0.4,           // fraccion maxima del beneficio en un solo dia
  dailyLossLimit: 600,        // $ (DLL de la firma)
  minTradingDays: null,
  minWinningDays: null, minWinningDayAmount: null,
  maxContracts: { minis: 2, micros: 20 },
  payout: { minDays: 5, minDayProfit: 100, maxFraction: 0.5, maxAmount: 1000, minRequest: 500, split: 0.9, beforeLive: 5 },
  activationFee: 0
}
```

### `accounts` — cada cuenta concreta

| Campo | Tipo | Notas |
|---|---|---|
| `firm`, `plan` | ref | |
| `number` | string, único por usuario | "LFE02599636700001" (el de la plataforma) |
| `alias` | string | Opcional: nombre corto para la interfaz |
| `phase` | enum de `plan.phases` | Fase actual |
| `status` | enum `active`, `passed`, `burned`, `closed` | |
| `startBalance` | number | Copia de `plan.startBalance` al abrir (por si la firma lo cambia luego) |
| `openedAt`, `closedAt` | Date | |
| `previousAccount` | ref `accounts` | La evaluación de la que sale una fondeada. Sustituye a los "grupos" |
| `ruleOverrides` | objeto de reglas | Lo que difiera del plan en esta cuenta |
| `personalLimits` | `{ dailyLoss, maxContracts, maxTradesPerDay }` | **Tus** límites, más estrictos que los de la firma (p. ej. DLL propio de $600 si la firma no lo tiene, o el tope diario de $210 de …001) |
| `notes` | string | |

### `trades` — una fila por cada salida de la tabla TRADES de Tradovate

Tradovate parte una posición en varias filas si se cierra en parciales. Se guarda tal cual
(es lo que se puede reconciliar con la plataforma) y las "entradas" se agrupan al leer.

| Campo | Tipo | Notas |
|---|---|---|
| `account` | ref | |
| `symbol` | string | "MNQZ6" |
| `root` | string | "MNQ", para agrupar entre vencimientos |
| `direction` | enum `long`, `short` | |
| `qty` | number | |
| `entryPrice`, `exitPrice` | number | |
| `entryAt`, `exitAt` | Date (UTC) | |
| `tradingDay` | string "YYYY-MM-DD" (Madrid) | Indexado |
| `grossPnl`, `commission` | number | Tal cual de la plataforma y la firma |
| `netPnl` | number | Derivado: bruto − comisión |
| `entryKey` | string | `account|entryAt`: agrupa los parciales de una misma entrada |
| `initialStopPts` | number | Lo pones tú |
| `riskAmount`, `rMultiple` | number | Derivados del stop |
| `setup` | string | Lo pones tú |
| `tags` | [string] | Aciertos y errores de ejecución |
| `emotion`, `notes` | string | |
| `source` | enum `tradovate_sync`, `manual`, `import` | |
| `dedupeKey` | string, único por usuario | `cuenta|huella|n`: que la sincronización no duplique |

### `movements` — dinero que no es P&L de trading (implementado)

Catálogo de tipos y segmentos: Drive, `Finanzas/Códigos de referencia`. Lógica: `backend/src/lib/accounting.js`.

| Campo | Tipo | Notas |
|---|---|---|
| `code` | string, único por usuario | `EV-FUT-LUC-25K-014-261116`. Lo asigna Claude |
| `date` | Date | |
| `type` | enum EV, RST, ACT, MEN, CM, SW, EDU, PY, RF, COM, APO, RET, CAM | El tipo decide el signo |
| `segment` | enum FUT, CFD, CEX, CAP, BET, TEC, OPS | División |
| `propFirm`, `account` | ref, opcionales | |
| `amount` | number > 0 | |
| `currency`, `fxRate` | USD/EUR, EUR por unidad (BCE) | |
| `treasury` | string | `WSE-USD`, `WSE-EUR`… o `CEO`: pagado con dinero personal, cuenta como aportación |
| `toTreasury`, `toAmount`, `toCurrency` | | Solo `CAM` |
| `note` | string | |

### `sessions` — el diario de cada día y cuenta

Lo que no es un trade: el plan antes de abrir, la revisión al cerrar y, si se tocó el DLL o se
quemó la cuenta, por qué. Sustituye a la colección `breaches` del artifact.

| Campo | Tipo | Notas |
|---|---|---|
| `tradingDay` | string | |
| `account` | ref, opcional | Vacío = el día en general |
| `plan` | string | Antes de abrir |
| `review` | string | Al cerrar |
| `mood` | 1–5 | |
| `ruleBreaks` | [enum] | `no_stop`, `averaging_down`, `oversize`, `overtrading`, `revenge`, `off_plan`, `news`, `off_hours` |
| `ruleBreaksProposed` | boolean | Propuestos por Claude y aún no revisados |

Único por `userId + tradingDay + account`.

### `syncRuns` — cada sincronización con la plataforma

| Campo | Tipo | Notas |
|---|---|---|
| `account` | ref | |
| `at` | Date | |
| `from`, `to` | string "YYYY-MM-DD" | Rango leído |
| `rows`, `imported`, `skipped` | number | |
| `platformTotal` | number | "G/P totales" de la plataforma, para reconciliar |
| `reconciled` | boolean | Suma de trades = total de la plataforma |
| `error` | string | |

Sirve para enseñar "sincronizado hoy a las 17:45" y para detectar huecos.

## Índices

| Colección | Índice |
|---|---|
| `trades` | `{userId, dedupeKey}` único · `{userId, account, entryAt}` · `{userId, tradingDay}` |
| `accounts` | `{userId, number}` único |
| `plans` | `{userId, firm, name}` único |
| `firms` | `{userId, name}` único |
| `movements` | `{userId, date}` · `{userId, firm, reference}` único si hay referencia |
| `sessions` | `{userId, tradingDay, account}` único |
| `syncRuns` | `{userId, account, at}` |

## Qué cambia respecto al código actual

| Hoy | Propuesta | Por qué |
|---|---|---|
| `rules` en cascada (global, clase de activo, firma, cuenta) | Reglas dentro de `plans` + `ruleOverrides` en la cuenta | Las reglas son del producto. La cascada de 4 niveles no se usa y complica |
| `accountgroups` | `previousAccount` en la cuenta | Un grupo solo servía para unir evaluación y fondeada |
| Sin plan: el saldo inicial y el producto van sueltos en la cuenta | `plans` | Comprar otra 25K es elegir un plan, no reescribir reglas |
| Sin `tradingDay` | `tradingDay` en trades y sesiones | Agrupar por día sin depender de la zona del servidor |
| Sin límites propios | `personalLimits` | Tu DLL de $600 no es regla de Lucid: es tuya |
| Sin diario ni motivos de breach | `sessions` | |
| Sin registro de sincronizaciones | `syncRuns` | Saber qué está al día y reconciliar con Tradovate |
| Nombres por defecto (`propfirms`, `accountgroups`) | Explícitos | |
| Tipos de movimiento en español (`cuota`, `cobro`) | En inglés | Coherencia con el resto del esquema; la interfaz sigue en español |

## Fuera por ahora

- **Capturas de pantalla**: necesitan almacenamiento de ficheros (Atlas no es buen sitio).
- **Definición de setups** (reglas de entrada, stop y objetivo): de momento `setup` es texto libre.
- **Otras divisiones** (Capital, Investing): irán en sus propias colecciones o en Investments-Manager.
