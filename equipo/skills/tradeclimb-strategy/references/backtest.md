# Ejecutar backtests y forward tests

Cargar en los peldaños 2-5 de la escalera (`design.md` §5). Aquí no se describe cómo sería un backtest: se corre.

**El motor no sabe nada de ninguna estrategia.** `assets/backtest.py` es un harness: sesiones, ejecucion de ordenes, gestion barra a barra, costes, ambiguedad intrabarra, metricas en R, IS/OOS y barridos. La logica de cada setup vive en `assets/strategies/<nombre>.py`.

| Pieza | Que es |
|---|---|
| `assets/backtest.py` | Harness. Solo stdlib. `--list` para ver que hay |
| `assets/strategies/*.py` | Un modulo por estrategia. Cinco arquetipos de fabrica |
| `assets/strategies/_template.py` | La plantilla. Una estrategia nueva son ~25 lineas |
| `assets/combine.py` | Test de aportacion marginal (`improve.md` §4) |
| `assets/range_reclaim.pine` | Gemelo en Pine de una de las familias, para cruzar |

**Garantia contra el look-ahead, por construccion y no por disciplina:** `setup()` solo recibe las barras ANTERIORES a la hora de arranque que declara la estrategia, y `signal()` solo recibe `bars[:i+1]`. Aunque el modulo intente mirar el futuro, no lo tiene.

### Escribir una estrategia nueva

Copia `_template.py` y define cuatro cosas: `PARAMS` (parametros y defaults), `START(P)` (hora a partir de la cual pueden dispararse senales), `setup(day, prep, P)` (contexto del dia, o `None` para saltarlo) y `signal(i, bars, ctx, P)` (devuelve el intent o `None`). El intent es `{dir, entry, stop, target}`; `entry` puede ser `"close"` o un precio limite, y el harness resuelve el llenado, la invalidacion previa y la gestion.

**Ante una estrategia que no encaja en ningun modulo existente, se escribe el modulo.** Aproximarla con el mas parecido cambia el trigger, y eso ya es otra estrategia.

**Regla del cruce:** cuando exista gemelo en Pine, los dos motores deben coincidir dentro de ~10 % con la misma configuracion. Si no, uno tiene un bug y el resultado no vale.

---

## 1. Control de aleatoriedad — SIEMPRE primero

Antes de correr nada sobre datos reales, corre la misma configuración sobre un random walk sintético:

```bash
python - <<'PY'
import random, csv, datetime as dt
random.seed(7); rows=[]; price=2400.0; d=dt.date(2025,1,2)
while d < dt.date(2026,7,1):
    if d.weekday()<5:
        t=dt.datetime.combine(d, dt.time(3,0)); end=dt.datetime.combine(d, dt.time(17,0))
        while t<end:
            o=price; c=o+random.gauss(0,0.9)
            h=max(o,c)+abs(random.gauss(0,0.5)); l=min(o,c)-abs(random.gauss(0,0.5))
            rows.append([t.strftime('%Y-%m-%d %H:%M'),round(o,2),round(h,2),round(l,2),round(c,2)])
            price=c; t+=dt.timedelta(minutes=5)
        price+=random.gauss(0,3)
    d+=dt.timedelta(days=1)
w=csv.writer(open('_control.csv','w',newline='')); w.writerow(['time','open','high','low','close']); w.writerows(rows)
print('control:',len(rows),'barras')
PY
```

**Si el motor encuentra edge ahí, el motor o la configuración están rotos.** Verificado en el primer uso: sobre random walk devuelve expectancy negativa o, en el mejor caso, +0,04R sobre 296 trades con el IC95 % cruzando el break-even y `N_nec=3153` — es decir, se niega a llamarlo edge. Ese es el comportamiento correcto.

---

## 2. Backtest local

Datos: exportar CSV del gráfico en TradingView (columnas `time,open,high,low,close`, hora del exchange).

```bash
python assets/backtest.py --list
python assets/backtest.py datos.csv --strategy range_reclaim \
  --set range=09:30-10:30 --set tfrac=0.5 --set rr=1.3 --set entry=retest \
  --cutoff 16:00 --cost-r 0.10 --split 2026-01-01 --trades-csv trades.csv
```

Los parámetros propios de cada estrategia van por `--set`; los del harness (coste, cutoff, intrabarra, split) son banderas normales. Los que cambian la economía entera, no el matiz:

- `--cost-r` — coste de ida y vuelta como fracción del stop. **Oro CFD ~0,10; futuros micro ~0,04.** Con 0 el backtest miente. Úsalo con tus fills reales en cuanto los tengas.
- `--set rr=0` (stop estructural) frente a un RR fijo — con RR fijo 1,3 el BE neto sale ~45 %; con stop estructural en el extremo barrido, el RR real cae y el BE sube por encima del 60 %. **Es la decisión más cara del diseño**, no un detalle de implementación.
- `--set entry=close|retest` — cambia el fill y, con él, la expectancy. El retest añade la invalidación "si toca el target antes del retest, no hay trade", que el harness aplica solo.
- `--intrabar` — por defecto **pesimista**: si stop y target caben en la misma barra, cuenta pérdida. El motor te dice qué % de trades fueron ambiguos; si pasa del 5 %, baja el timeframe, porque el resultado depende de una suposición y no del mercado.
- `--set qlo=0 --set qhi=0.25` — filtro de cuartil de cierre del rango (test IB25/75). Los parametros propios de cada estrategia van siempre por `--set`.

Salida por línea: `n · WR con IC95 % · expectancy R · BE neto · margen sobre BE · N necesaria · peor racha · maxDD en R · trades/mes`. El motor **se niega a declarar edge** si el WR no supera el BE neto o si el IC95 % lo cruza.

### Disciplina de muestra

`--split FECHA` parte in-sample / out-of-sample. **El OOS es de un solo uso**: en cuanto lo miras, reoptimizar exige ventana nueva (`design.md` §6, guarda 3). El desglose por año sale automático cuando hay más de uno — un edge que solo vive en un año es exposición a régimen sin declarar.

### Test de meseta

```bash
python assets/backtest.py datos.csv --strategy range_reclaim --cost-r 0.10 \
  --sweep tfrac=0.25,0.4,0.5,0.6,0.75
```

Funciona sobre cualquier parámetro de cualquier estrategia: `--sweep rr=1.0,1.5,2.0,2.5,3.0`, `--sweep squeeze=0.5,0.6,0.7`.

Progresión suave = meseta = señal. Pico aislado en un valor = ruido. Aplica igual a la ventana horaria: corre la misma ±15 y ±30 minutos.

---

## 3. Backtest en TradingView

`tv_health_check` → si falla, avisa al usuario y `tv_launch`. Luego `chart_set_symbol` + `chart_set_timeframe`, y **el gráfico en horario de Nueva York**.

Cadena: `pine_new` → `pine_set_source` con `assets/range_reclaim.pine` → `pine_smart_compile` → `pine_get_errors` si falla → `data_get_strategy_results` y `data_get_trades` → `capture_screenshot` región `strategy_tester`.

Higiene obligatoria: comisión y slippage a valores reales en las propiedades de la estrategia (el `costR` del script cubre el coste sobre el riesgo, pero el tester tiene sus propios campos y hay que ponerlos también); nada de `request.security` sin `lookahead_off`; y si el nº de trades del tester es menor que la muestra exigida, el resultado es "insufficient data", no un resultado.

`batch_run` corre la misma lógica sobre varios símbolos y timeframes: un edge que solo aparece en una combinación es sospechoso.

---

## 4. Forward test

Tres cosas distintas que la gente confunde. Se hacen en este orden.

### a) Walk-forward (sigue siendo histórico)

Repetir `--split` avanzando la fecha: entrenar en la ventana N, verificar en N+1, mover. Lo que buscas no es que gane siempre, sino que **la degradación entre ventanas sea estable**. Degradación creciente = el edge se está muriendo o nunca existió.

### b) Replay a ciegas — peldaño 4, el test honesto

Es el único modo de medir lo que el backtest no puede: si las reglas son **operables en tiempo real**. Herramientas: `replay_start`, `replay_step`, `replay_trade`, `replay_status`, `replay_stop`.

Protocolo, y el protocolo es lo que le da valor:

1. Las reglas escritas y cerradas **antes** de empezar (los 14 campos). Si se cambian a mitad, la sesión se descarta entera.
2. Fecha de inicio elegida sin mirar qué pasó después.
3. `replay_step` barra a barra. **Nunca a la derecha del punto de replay. Nunca `autoplay` en una zona de decisión.**
4. Cada trade se registra al tomarlo, no después. Los "casi" también.
5. Mínimo 30 trades.
6. Al cerrar: comparar contra el backtest con la misma configuración.

Log, una línea por evento:

```
fecha | hora ET | tomado/descartado | dir | entrada | stop | target | R | regla que lo justifica | dudas
```

La columna **"descartado"** es la más importante: si descartas setups que cumplían las reglas, tienes un filtro no escrito — el mismo residuo discrecional que `distill.md` §6 mide en los demás. Cuantifícalo sobre ti.

Divergencia grande contra el backtest = las reglas no son operables en tiempo real, o hay discrecionalidad sin declarar. Sesgo residual conocido: en replay conoces el régimen del periodo y no hay ni dinero ni fatiga. El replay valida **las reglas**, no la disciplina.

### c) Sim o cuenta pequeña — peldaño 5

Un mes o 30 trades con ejecución real. Lo que se mide aquí es una sola cosa: **si el slippage real coincide con el `c` que asumiste**. Si no coincide, vuelve al peldaño 2 con el `c` corregido — toda la economía cambia.

---

## 5. Trampas verificadas al correr esto

- **Ventana sin barras → cero trades, sin error.** Si el CSV no cubre la ventana o el huso está mal, el motor no encuentra nada y parece que el setup no se da nunca. Ahora avisa (`AVISO: N de M días sin barras suficientes`). Si lo ves, revisa `--tz-shift` antes que la estrategia.
- **Consola de Windows en cp1252** revienta con caracteres no ASCII. El script reconfigura stdout a UTF-8; si lo modificas, no metas símbolos raros en los `print`.
- **La ambigüedad intrabarra no es marginal.** En una configuración real del control salió el 9 % de los trades. Con supuesto optimista ese 9 % cambia de signo y puede voltear el veredicto. Por eso el defecto es pesimista y el motor la cuenta.
- **Cambiar de stop fijo a stop estructural mueve el BE del 45 % al 63 %.** Dos "mismas estrategias" con distinta lógica de stop son estrategias distintas y no comparten evidencia.

- **Muestra irrisoria disfrazada de resultado.** Una config demasiado restrictiva daba 2 trades y el informe imprimia un IC95 % del -19 % al 119 %. Ahora por debajo de 10 trades no se calculan metricas y se avisa de que la estrategia probablemente no dispara.
- **Normalizar mal una medida de volatilidad.** El modulo de breakout comparaba rango_12/12 con rango_60/60: el rango crece ~sqrt(n), no ~n, asi que el filtro no se activaba casi nunca (2 trades en ano y medio). Se arreglo midiendo ventanas del mismo tamano. **Un modulo que apenas dispara casi siempre tiene un bug de normalizacion, no un mercado sin oportunidades.**
- **Un parametro que no cambia nada.** El barrido de meseta sobre `rr` devolvio cinco filas identicas: el modulo declaraba el parametro y no lo usaba. **Filas identicas en un barrido = parametro muerto**, no meseta. Es el diagnostico gratis que da el barrido.
- **Beneficio que sale de la hora de corte.** Un modulo nuevo dio +0,298R sobre datos aleatorios y parecia superar el break-even. El desglose de salidas lo explico: 15 cierres por corte horario, todos ganadores, +3,18R de media, ~48R de los ~68R totales. La salida por corte es asimetrica (para al perdedor en -1R y deja correr al ganador hasta la campana), asi que si la estrategia no define su salida, **el resultado es del motor y no de la estrategia**. El informe ahora avisa cuando mas del 25 % del resultado viene de ahi. Corolario: el campo 12 de la ficha (gestion y tiempo maximo en posicion) no es un adorno.
- **El control de aleatoriedad puede dar falso positivo en una sub-particion.** Corriendo `vwap_pullback` sobre random walk, la fila OUT-OF-SAMPLE dio +16,4pp de margen con N_nec por debajo de la n observada: parecia edge sobre datos sin edge por construccion. **Que hacer: el veredicto lo fija la fila TOTAL, no la mejor sub-particion.** Si una particion concreta luce bien sobre el control, eso es la tasa de falsos positivos del propio metodo, y es un recordatorio de que elegir la ventana que mejor sale es exactamente la guarda 6 de `design.md` §6.
- **Modulos con estado entre dias**: si el modulo guarda algo entre sesiones (como el cierre del dia anterior), TIENE que exponer `reset()`. El harness la llama al inicio de cada corrida. Sin ella, un `--sweep` arrastra el estado de la ultima iteracion al primer dia de la siguiente: look-ahead real, y cambia en silencio que dias entran al backtest.
- **Un intent con stop y target del mismo lado del entry** se "gana" sin que el precio se mueva. Salio con `tfrac=0`: el motor devolvia +1,30R sobre un mercado plano. El harness ahora rechaza esos intents y los cuenta aparte; si ves ese aviso, los parametros estan generando trades imposibles.
