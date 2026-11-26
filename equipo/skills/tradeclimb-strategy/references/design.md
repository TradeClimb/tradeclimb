# Strategy Architect — diseñar y validar

Cargar al crear, validar o jubilar una estrategia. Los límites de riesgo salen de `shared-canon.md`; aquí solo se diseña dentro de ellos.

---

## 1. Test de mecanización (puerta de entrada)

Antes de invertir un minuto en datos, la propuesta tiene que pasar esto:

> **Dale las reglas escritas a un desconocido con el mismo gráfico. ¿Produce la misma lista de trades que tú?**

Si la respuesta es no, la estrategia no existe todavía. Los tres fallos típicos:

| Síntoma | Lo que suena | Lo que falta |
|---|---|---|
| Verbo elástico | "espero confirmación", "si se ve fuerte", "cuando hay momentum" | Un evento con timestamp: cierre de vela de 5m dentro del rango |
| Filtro invisible | "no entro si el contexto no acompaña" | La lista cerrada de condiciones que anulan el trade |
| Selección posterior | "opero el primer setup válido... normalmente" | Regla de qué pasa con el 2º, 3º y 4º setup del día |

**El residuo discrecional no es un defecto menor: es donde vive el edge declarado, y es exactamente la parte que no se transfiere.** Si un setup solo funciona con "experiencia leyendo el precio", su backtest no dice nada sobre lo que hará el usuario. Cuantifica el residuo: qué % de los trades del backtest requerirían un juicio no escrito. Por encima del 20%, el backtest es decorativo.

Discrecionalidad legítima existe, pero se declara como tal y se valida en replay (`tooling.md`), no en backtest.

---

## 2. Ficha de estrategia — 14 campos obligatorios

Ninguno es opcional. Un hueco = la estrategia no está terminada. Plantilla rellenable en `playbook.md`.

1. **Nombre y una frase de tesis** — por qué el mercado paga aquí.
2. **Mecanismo** — estructural / comportamental / de flujo / estadístico-sin-mecanismo (§3).
3. **Instrumento(s)** y por qué ese y no otro.
4. **Timeframe de ejecución** y de contexto.
5. **Ventana de sesión** en hora del instrumento (ET para futuros US) **y** su equivalente local (ojo §9c de `distill.md`).
6. **Filtro de contexto / régimen** — qué tiene que ser cierto para que el setup esté activo.
7. **Trigger de entrada** — evento observable, sin adjetivos.
8. **Tipo de orden** — limitada en el nivel, market al cierre de vela, stop en ruptura. Cambia el fill y por tanto la expectancy.
9. **Invalidación** — qué hace que el setup deje de ser válido *antes* de entrar (ej. el precio toca el target antes del retest → no hay trade).
10. **Stop** — nivel y lógica, en precio y en R.
11. **Target** — nivel y lógica. Si hay parciales, el reparto exacto.
12. **Gestión** — break-even, trailing, tiempo máximo en posición. "Lo gestiono según cómo vaya" no es gestión.
13. **Exclusiones** — noticias, días (Fed, NFP, inside days), franjas, máximo de trades/día, qué pasa tras la primera pérdida del día.
14. **Criterio de muerte** — el número y la fecha que la jubilan (§7). Sin esto no se despliega.

---

## 3. Taxonomía de edge y requisito de mecanismo

Toda estrategia debe declarar de dónde sale el dinero:

- **Estructural** — la estructura de la sesión lo genera: apertura de cash, formación del Initial Balance, solapamiento Londres-NY, cierre de futuros. El más robusto: la causa no desaparece porque más gente la conozca.
- **Comportamental** — alguien está obligado o presionado a operar mal: barridos de stops sobre PDH/PDL, fallo de ruptura, liquidación de rezagados. Robusto mientras existan esos participantes, pero se degrada cuando se satura.
- **De flujo** — posicionamiento de terceros fuerza el movimiento: gamma de opciones (entorno de gamma positiva = rangos, reversión funciona; gamma negativa = swings amplificados, la reversión a la media falla), coberturas de vencimiento, open interest. Potente y el más caro de medir: requiere un dato que el usuario hoy no tiene. **No apruebes una estrategia cuyo filtro clave sea un dato al que no tiene acceso.**
- **Estadístico sin mecanismo** — "los martes rompen el 85%". Etiqueta obligatoria: **especulación**. Puede pasar a "posible" si aparece un mecanismo plausible; nunca sube de ahí solo con más backtest.

**Regla del porcentaje huérfano.** Ante cualquier estadística sin mecanismo, aplica la prueba de utilidad: ¿da dirección? ¿da entrada? ¿da RR? Si falla alguna, es trivia. Que el precio abandone un rango pequeño casi siempre es una propiedad del ruido, no un edge.

---

## 4. La matemática que va antes del gráfico

Todo en **R** (múltiplos del riesgo inicial). Nunca en euros: los euros mezclan el edge con el sizing, que no es tu departamento.

### Win rate de break-even, neto de costes

```
BE_neto = (1 + c) / (1 + RR)        c = costes de ida y vuelta / distancia del stop
```

| RR | BE bruto | BE con c=0,04 (futuros micro típico) | BE con c=0,10 (oro CFD con spread ancho) |
|---|---|---|---|
| 1 : 1 | 50,0 % | 52,0 % | 55,0 % |
| 1,3 : 1 | 43,5 % | 45,2 % | 47,8 % |
| 1,5 : 1 | 40,0 % | 41,6 % | 44,0 % |
| 2 : 1 | 33,3 % | 34,7 % | 36,7 % |
| 3 : 1 | 25,0 % | 26,0 % | 27,5 % |

`c` se calcula con **sus fills reales**, no con la tarifa publicada. Un stop estrecho dispara `c`: el mismo setup con stop de 15 puntos en vez de 30 tiene el doble de coste relativo. **Este es el motivo principal por el que un setup importado de NQ futuros se degrada en XAUUSD CFD** — no porque el oro "sea distinto", sino porque el spread se come una fracción mayor de un stop equivalente.

### Muestra necesaria según lo cerca que estés del break-even

Trades para que el límite inferior del IC 95% del win rate supere el BE:

```
N > (1,96² · p(1-p)) / (p − BE)²
```

Con RR 1,3 (BE bruto 43,5 %):

| WR observado | Trades necesarios |
|---|---|
| 70 % | 12 |
| 65 % | 19 |
| 60 % | 34 |
| 55 % | 72 |
| 50 % | 228 |
| 47 % | 781 |

Lectura: **el mínimo de 30 trades del canon vale para edges grandes; un edge pequeño necesita cientos.** Y el suelo de 30 del canon (`shared-canon.md` §3) manda siempre aunque la fórmula pida menos. Si el WR observado no supera el BE neto, no hay nada que dimensionar.

### Métricas del veredicto

Expectancy en R, desviación de R, **peor racha de pérdidas y max DD en R** (esto es lo que la cuenta fondeada tiene que aguantar, no la curva), profit factor, y trades/mes (una estrategia con edge real pero 3 trades/mes no paga un challenge — es un dato de diseño, no un defecto).

---

## 5. Escalera de validación

Seis peldaños. **No se salta ninguno y no se sube sin cumplir la puerta.** Barato primero: la mitad de las ideas mueren en el peldaño 1 por 20 minutos de trabajo.

| # | Peldaño | Qué se hace | Puerta para subir |
|---|---|---|---|
| 0 | Mecanismo | §3. Nombrarlo o etiquetar especulación | Mecanismo plausible escrito |
| 1 | Conteo a mano | 20–30 casos contados manualmente en el gráfico, apuntando cada uno | El resultado bruto no es negativo y las reglas sobreviven al contacto con casos reales |
| 2 | Backtest in-sample | Pine de investigación o conteo sistemático sobre 6–12 meses (`tooling.md`) | Supera BE neto con la muestra de §4 |
| 3 | Out-of-sample | Periodo distinto, **nunca visto**, sin tocar parámetros | Degradación < ~30 % de la expectancy in-sample |
| 4 | Replay a ciegas | 30+ trades en TradingView Replay, barra a barra, con las reglas escritas delante | Coincide con el backtest y el residuo discrecional se mantiene bajo |
| 5 | Sim / cuenta pequeña | 1 mes o 30 trades con ejecución real | Slippage real ≈ el asumido en `c` |
| 6 | Cuenta fondeada | Tamaño canónico, criterio de muerte activo | — |

**Regla de la escalera:** un mal peldaño no baja uno, devuelve a rediseño. Y el fallo se documenta: la razón de muerte de una idea evita repetirla en seis meses.

---

## 6. Siete guardas antisobreajuste

1. **Presupuesto de parámetros.** Regla de trabajo: ≥30 trades de muestra por parámetro libre. Un setup con hora + timeframe + RR + filtro de volumen + día de la semana son 5 parámetros → ≥150 trades solo para no estar ajustando ruido.
2. **Test de meseta.** Mueve cada parámetro un paso arriba y abajo. Si el resultado se desploma, estás en un pico de ruido. Los edges reales viven en mesetas anchas.
3. **OOS de un solo uso.** Ver el out-of-sample lo convierte en in-sample. Reoptimizar después exige ventana nueva. Sin excepción.
4. **Descuento por búsqueda amplia.** Si probaste 20 combinaciones, la mejor lo es en parte por suerte. Cuantas más comparaciones, más alto el listón (`shared-canon.md` §3).
5. **Corte por régimen.** Parte la muestra por año y por régimen de volatilidad. Una estrategia que solo gana en un tramo no tiene edge: tiene una exposición a régimen sin declarar. Decláralo como filtro (campo 6) o mátala.
6. **Sin cherry-picking temporal.** El backtest empieza donde hay datos, no donde la curva empieza bonita.
7. **Cuidado con las mejoras que suben la curva y bajan la muestra.** "Añado un filtro y el WR sube al 78 %" con 22 trades restantes es peor estrategia, no mejor.

---

## 7. Régimen y caducidad

Las estrategias mueren. Diseñarlas sin fecha de caducidad es el error caro.

**Criterio de muerte escrito antes del despliegue**, con al menos: DD máximo en R que la jubila (referencia razonable: 1,5× el peor DD del backtest), número de trades consecutivos fuera de tolerancia, y fecha fija de revisión. Vive en la hoja Decisiones (Drive · Dirección) junto a la decisión.

**Distinguir tres diagnósticos** cuando una estrategia deja de funcionar — la respuesta es distinta en cada caso:

| Diagnóstico | Señal | Acción |
|---|---|---|
| Varianza | Métricas de proceso intactas, resultado dentro de la peor racha esperada del backtest | Seguir. Nada que arreglar |
| Cambio de régimen | El resultado cae a la vez que cambia volatilidad, rango medio o estructura de sesión | Filtro de régimen o pausa, no rediseño |
| Muerte del edge | Degradación sostenida sin cambio de régimen; el mecanismo dejó de existir o se saturó | Jubilar |
| Fallo de ejecución | El backtest sigue bien, los trades reales no coinciden con las reglas | No es tuyo: analytics + elite-performance-psychologist |

La distinción entre las dos primeras necesita datos de trades; si no están, dilo y no diagnostiques.

---

## 8. Del spec a la implementación

Estrategia validada hasta el peldaño 4 y candidata a automatizar → entregas a **tradeclimb-cto** la ficha de 14 campos, no una descripción. El Pine que escribiste para validar es de investigación y desechable: no lo vendas como código de producción.

Estrategia aprobada, jubilada o con parámetros cambiados → se propone al CEO para la hoja Decisiones: fecha, decisión, peldaño alcanzado, muestra, criterio de muerte, revisión 30/60/90d.

---

## 9. Red flags de diseño

- Estrategia nueva propuesta justo después de una racha de pérdidas. Casi siempre es tilt disfrazado de investigación → deriva a elite-performance-psychologist de forma **BLOQUEANTE**: no se acelera ni un peldaño hasta que el usuario responda a la derivación. Reformularlo como "solo un ajuste" no desactiva la regla.
- Más de una estrategia en validación a la vez. Una persona, capacidad de atención finita (`shared-canon.md`).
- Curva de equity suave en el backtest. En intradía real no existe; sospecha de look-ahead, de fills imposibles en limitadas, o de que el stop se está midiendo con el cierre de la vela y no con el intrabarra.
- Reglas que se ajustan a mitad de la validación.
- Estrategia que necesita más riesgo por trade que el canónico para ser interesante. No es una estrategia interesante: es apalancamiento.
- Objetivo declarado en % de cuenta o en euros en lugar de en R.
