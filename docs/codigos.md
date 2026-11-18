# Códigos de referencia

Estado: **aprobado** (2026-11-18, decisión 20). Sustituye a la convención de Manager.io, cuyo histórico se queda como está.

## Formatos

| Qué | Formato | Ejemplo |
|---|---|---|
| Cuenta | `{SEG}-{FIRMA}-{TAMAÑO}-{NNN}` | `FUT-LUC-25K-014` |
| Movimiento de una cuenta | `{TIPO}-{CUENTA}-{AAMMDD}` | `EV-FUT-LUC-25K-014-261116` |
| Movimiento sin cuenta | `{TIPO}-{SEG}-{PROVEEDOR}-{AAMMDD}` | `SW-OPS-TV-261201` |

- El código de la cuenta se asigna al comprarla y no cambia. Un reset conserva el código.
- `NNN`: contador por segmento, obligatorio. Continúa el histórico: **FUT sigue en 014 y CFD en 061**.
- Si dos códigos coinciden el mismo día, se añade un sufijo: `-2`, `-3`…

## Segmentos

| Código | Qué es |
|---|---|
| `FUT` | Fondeo · Futures |
| `CFD` | Fondeo · CFDs |
| `CEX` | Capital externo |
| `CAP` | Capital propio |
| `BET` | Apuestas |
| `TEC` | Technology |
| `OPS` | Costes comunes y movimientos de la empresa (aportaciones, cambios de moneda, comisiones bancarias) |

## Tipos

| Tipo | Qué es | Lleva |
|---|---|---|
| `EV` | Evaluación | cuenta |
| `RST` | Reset | cuenta |
| `ACT` | Activación | cuenta |
| `MEN` | Cuota recurrente de una cuenta (Darwinex, Apex mensual) | cuenta |
| `PY` | Payout | cuenta |
| `RF` | Devolución de la cuota (va aparte del payout) | cuenta |
| `CM` | Comisión. De retirada: con la cuenta. Bancaria: `CM-OPS-{tesorería}` | cuenta o proveedor |
| `CAM` | Cambio de moneda | proveedor |
| `SW` | Software | proveedor |
| `EDU` | Formación | proveedor |
| `COM` | Comisión de Betting (ingreso) | proveedor |
| `APO` / `RET` | Aportación / retirada del CEO: `APO-OPS-CEO-{AAMMDD}` | — |

## Firmas y proveedores

Catálogo cerrado. Uno nuevo se añade aquí antes de usarlo.

| Código | Quién | Código | Quién |
|---|---|---|---|
| `LUC` | Lucid Trading | `DWX` | Darwinex Zero |
| `TDF` | Tradeify | `AXI` | Axi |
| `APX` | Apex | `RS` | Rise |
| `FTX` | Funding Ticks | `WSE` | Wise |
| `5ERS` | The 5%ers | `RVL` | Revolut |
| `FTMO` | FTMO | `TV` | TradingView |
| `ALPH` | Alpha Capital | `TZ` | TradeZella |
| `ORF` | Orion Funded | `STT` | Social Trader Tools |
| `WSF` | WSF | `CEO` | El CEO |

## Reglas

- **La app genera el código a partir de los campos.** Nadie lo teclea ni lo edita.
- **Todo movimiento lleva código.**
- **La clasificación vive en los campos** (división, categoría, tesorería), no en el código.
- **Fecha en AAMMDD**, para que los códigos se ordenen por fecha.

## Fallos de Manager.io que corrige

| Fallo | Corrección |
|---|---|
| La mesa solo aparecía en futuros | El segmento va siempre |
| Orion como `ORF` y `0F` | Catálogo cerrado |
| Payouts sin contador (`#0XX`) | El contador es obligatorio y sale de la cuenta |
| Reset con el contador de otra cuenta | `RST` conserva el código de la cuenta |
| 200K en el código y 100k en la descripción | El código se genera |
| `SW-TV` frente a `SW-OP-TV`, y `EV` usado como área | El área sale del código |
| 11 apuntes sin código | El código es obligatorio |
| Refund mezclado con el payout | `RF` aparte |
| DDMMYY no ordena | AAMMDD |
