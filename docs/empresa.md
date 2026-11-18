# TradeClimb: la empresa

Estado: **en definición** (iniciado el 2026-11-17). Lo marcado como *decidido* no se reabre sin motivo;
lo marcado como *abierto* está pendiente.

## Qué es

TradeClimb es una empresa de trading de una sola persona. *Decidido:* hoy es **solo una marca**, sin
entidad legal; se opera como persona física. Por eso la frontera entre el dinero de la empresa y el
personal no la marca la ley: hay que fijarla nosotros (ver Tesorería).

## Política global

**Acción, no justificación.** Se habla lo mínimo. Todo va orientado a la acción. Ninguna decisión se
justifica, salvo que se pida explícitamente el porqué. Vale para el CEO, para el Jefe de gabinete y para
todos los puestos. Excepción: si el CEO se equivoca, se le dice por qué, en una frase.

## Situación: resurrección

*Decidido:* la empresa **entró en default en junio de 2026** y el objetivo ahora es resucitarla. Hoy solo
hay una cosa en marcha: **Fondeo, mesa Futures** (tres evaluaciones Lucid Flex 25K abiertas el
2026-11-16, más la Tradeify 50K). Todo lo demás está en pausa.

**Punto de partida.** Caja de TradeClimb: 0. Todo lo que entra es una **aportación del CEO**, con un tope de
**350 €** ("ideal mucho menos"). Ya se han gastado $136,50 en las tres Lucid Flex 25K (cupón VAULT del 30%:
$45,50 cada una). Está quemada la …002. La …001 sigue viva tras tocar el DLL el primer día, y a la …003
le quedan unos $400 hasta el suelo.

**Qué es "resucitada".** Primero, una cuenta fondeada. Después, un payout que haga girar la rueda.

El plan de negocio (fases, presupuesto, reglas de ejecución y reparto de payouts) se define en la
siguiente fase, cuando la arquitectura de la empresa esté cerrada.

## Divisiones

*Decidido:* las divisiones se parten **por de quién es el capital**, no por instrumento. Futures y CFDs
tienen el mismo modelo de negocio (pagas evaluación, operas capital ajeno y cobras payouts), las mismas
métricas y los mismos datos, así que son mesas de una misma división. Los nombres de marca (TradeClimb
Futures…) se conservan como nombre de la mesa.

| División | Modelo | Mesas | Estado | Segmento en Manager.io |
|---|---|---|---|---|
| **Fondeo** | Cuota de evaluación, capital de la firma, reparto del beneficio | **Futures** (Lucid, Tradeify) · **CFDs** (The 5%ers, FTMO, Orion, Alpha…) | Futures activa · CFDs en pausa | Prop Trading, Futures |
| **Capital externo** | Capital asignado por historial, sin evaluación (Axi Select, Darwinex Zero) | — | En pausa | Capital Externo |
| **Capital** | Trading con dinero propio | — | En pausa | Ganancias de capital propio |
| **Apuestas** | Apuestas deportivas | — | En pausa | Apuestas |
| **Technology** | Herramientas internas: esta app, bots. No es un producto | — | Interna | Tecnología |
| *Operaciones* | No es división: costes comunes (software, formación, comisiones bancarias, retribución) | — | — | Operaciones |

**Fuera de la empresa (por ahora):** Investing. Las inversiones a largo plazo son personales y viven en
Investments-Manager. En Manager.io siguen como activos (SP500, Cartera Metal, Nextil) y saldrán de ahí
cuando se migre.

## Qué cubre cada sistema

| Sistema | Papel |
|---|---|
| **App TradeClimb** | *Decidido:* todo el trading: Fondeo, Capital externo y Capital (cuentas, trades, reglas, riesgo). Destino previsto de la contabilidad de gestión (abajo). |
| **Investments-Manager** | Inversión personal. La app se podrá embeber en él más adelante. |
| **Manager.io** | Contabilidad de junio de 2025 a abril de 2026. Sin apuntes desde el 15 de abril de 2026. |
| **Notion** | Conocimiento: psicología, playbook, decisiones. |
| **Google Drive** (javier.tradeclimb) | Ficheros: recibos, extractos, informes. La app solo guarda enlaces. |

## Contabilidad

**Hechos.** Manager.io tiene unos 120 pagos, 20 cobros y 14 payouts, con plan de cuentas por firma
(ingresos 4xxxx, gastos 5xxxx) y un código de referencia propio
(`PY-FUT-TDF-50K-270226-006`: tipo-mesa-firma-tamaño-fecha-cuenta). Hubo pausa en el trading desde
junio de 2026 y quedan apuntes sin registrar.

**Objetivo del usuario:** dejar Manager.io o, como mínimo, que Claude lo alimente para no apuntar a mano.

**Recomendación (abierta):** migrar a la app, no integrar.

- Al ser solo una marca, lo que hace falta es contabilidad de gestión (caja, costes e ingresos por
  división y por firma, payouts), no libros por partida doble.
- Manager.io se dejó de usar por la fricción de apuntar a mano. Integrar exige tenerlo corriendo como
  servidor para su API, y seguiría siendo un segundo sitio.
- `movements` ya cubre la mayor parte. Faltarían:
  - cuentas de tesorería;
  - división y categoría por apunte;
  - moneda y cambio EUR/USD;
  - aportaciones y retiradas del dueño (lo que Manager.io llama capital aportado y salario).
- El código de referencia de Manager.io pasa a `movements.reference`.
- Antes de apagar Manager.io: confirmar con tradeclimb-fiscal qué registros pide Hacienda a una persona física.

*Abierto:* qué hacer con el histórico (importarlo o no) y cuándo completar lo que falta por registrar.

## Tesorería

*Decidido* (2026-11-18, decisión 18). Moneda principal: **USD** (cuotas y payouts).

| Cuenta | País | Uso |
|---|---|---|
| **Wise** (USD + EUR) | Bélgica (Wise Europe SA, IBAN BE) | **Única cuenta de TradeClimb**: cuotas, payouts y costes |
| Revolut (EUR + USD) | Malta | Personal. Las aportaciones del CEO salen de aquí y se apuntan como aportación |
| Imagin | España | Sin uso |
| Santander | España | Sin uso |

- **Comisiones de Wise:** recibir USD por ACH, gratis; wire entrante en USD, 6,11 $; SWIFT, aparte.
- **Fiscal:** Wise y Revolut son cuentas en el extranjero. Si su saldo conjunto pasa de 50.000 €, hay que
  presentar el modelo 720. Lo vigila el CFO.
- **Pendiente:** por qué vía paga cada firma (ACH, wire o Rise). Va en la ficha de cada firma.

Cada movimiento en la app lleva la cuenta de tesorería por la que pasó.
