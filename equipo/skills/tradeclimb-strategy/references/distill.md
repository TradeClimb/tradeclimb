# Strategy Analyst — ingeniería inversa de estrategias

Cargar tras la ingesta (`ingesta.md`). Aquí se convierte un corpus en **reglas reconstruidas y verificadas**, se sintetizan varias fuentes y se traduce a la operativa del usuario.

---

## 0. Principio rector

> **Sus trades son la verdad. Sus reglas son una hipótesis.**

Nadie es un narrador fiable de su propio proceso. Los traders describen el método que creen seguir, no el que siguen: omiten filtros que aplican por costumbre, idealizan la entrada, y olvidan las excepciones. Por eso la reconstrucción **se infiere de los trades y se contrasta con lo declarado**, nunca al revés.

Corolario: cuando la reconstrucción y la declaración chocan, gana la reconstrucción, y la discrepancia es un hallazgo del dossier — no un error a corregir.

---

## 1. Pipeline

```
corpus  →  §2 versiones  →  §3 tabla de trades  →  §4 spec candidato
                                                        ↓
        §9 traducción  ←  §8 síntesis multi-fuente  ←  §5 falsación
                ↓
        peldaño 0-1 de design.md
```

Ningún paso se salta. La falsación (§5) es la que separa este trabajo de un resumen.

---

## 2. Timeline de versiones (antes que nada)

Ordena el corpus por fecha y busca los pivotes: *"he dejado de operar X"*, *"ahora uso Y en vez de Z"*, cambios de instrumento, cambios de RR.

**Reconstruye la versión ACTUAL, no el promedio histórico.** Este es el error silencioso más caro de la destilación: mezclar posts de 2024 con posts de 2026 produce un Frankenstein que nadie ha operado nunca, con la evidencia de una versión y los parámetros de otra.

Señales de pivote que importan especialmente:
- **Cambio de lógica, no de parámetro.** Pasar de reversión a la media a continuación de tendencia con el mismo nombre de setup es una estrategia distinta. Que conserve el nombre no la hace la misma.
- **Setup abandonado.** Si dejó de operar algo, la razón vale más que el setup: normalmente es el régimen o el coste lo que lo mató, y eso te aplica a ti también.
- **Cambio de instrumento o de vehículo.** Invalida los parámetros anteriores por completo.

Salida: tabla `versión | desde | hasta | qué cambió | evidencia disponible en esa ventana`. Solo se reconstruye la versión con corpus suficiente.

---

## 3. Tabla de trades observados

Verdad de campo. Una fila por trade publicado de la versión elegida, **solo de los periodos completos** marcados en la ficha de corpus:

```
fecha | hora (ET) | instrumento | dir | entrada | stop | target | resultado R | artefacto
```

Huecos: si falta la hora exacta, el trade **no sirve para falsar** un setup de franja horaria — márcalo como no utilizable en vez de estimarla. Si falta el stop, no puedes calcular R ni verificar el RR declarado.

Con la tabla ya salen hallazgos gratis, antes de reconstruir nada: distribución horaria real (¿opera de verdad en la franja que dice?), trades por día, RR real vs declarado, y **los días en los que no operó** — que son la mitad de la información.

---

## 4. Spec candidato

Rellena los 14 campos de `design.md` §2 y **etiqueta cada campo**:

- **`[D]` declarado** — lo dice explícitamente. Cita el artefacto.
- **`[I]` inferido** — deducido de la tabla de trades. Anota de cuántos casos.
- **`[?]` desconocido** — ni lo dice ni se deduce. **Se queda vacío.**

Un spec candidato honesto tiene huecos. Rellenarlos "con criterio" es exactamente lo que invalida el ejercicio: un `[?]` te dice dónde investigar; un parámetro inventado te dice una mentira con la misma tipografía que un hecho.

El **esqueleto mecánico** (los campos 7-11) casi siempre colapsa a una secuencia corta. Escríbelo sin números primero — verás que métodos que se presentan como distintos son el mismo con otra parametrización.

---

## 5. Falsación contra sus propios trades ← el paso clave

Coge el spec candidato y compruébalo contra la tabla de §3. Con TradingView: `chart_set_symbol` + `chart_set_timeframe`, `chart_scroll_to_date` a cada timestamp, o `replay_start` en esa fecha para verlo como él lo vio.

Dos preguntas por cada día del corpus:

**a) ¿La regla habría producido el trade que él tomó?** (cobertura)
**b) ¿La regla produce ese día trades que él NO tomó?** (precisión)

Cada fallo significa algo distinto y concreto:

| Fallo | Diagnóstico | Qué hacer |
|---|---|---|
| La regla no genera un trade que él sí tomó | El trigger real es más laxo, o hay una condición permisiva no declarada | Relajar el trigger y re-verificar contra todo el corpus |
| La regla genera trades que él no tomó | **Hay un filtro invisible** | Buscar qué tienen en común los descartados |
| La regla genera el trade pero en otro nivel/hora | El tipo de orden o la referencia del nivel están mal reconstruidos | Revisar campo 8 y 10 |

> **El segundo caso es lo más valioso de todo el ejercicio.** Los setups que cumplían las reglas y aun así no operó definen el filtro que no ha publicado — y ese filtro suele *ser* el edge. Cuando alguien dice "no lo opero mecánicamente, uso datos y experiencia", esos descartes son la única forma de ver qué significa eso en la práctica.

**Cobertura mínima:** calcula `% de sus trades que la regla reproduce`. Por debajo del ~70 %, la reconstrucción no es fiable y hay que decirlo con ese número. No presentes un spec al 45 % de cobertura como "su estrategia".

**Recordatorio de sesgo:** si el corpus está sesgado a ganadoras (`ingesta.md` §4), una regla que reproduce el 95 % de sus trades publicados está ajustada a sus mejores días. Cobertura alta sobre corpus sesgado ≠ buena reconstrucción.

---

## 6. Residuo discrecional

Todo lo que hace "con criterio", "con datos", "con experiencia": filtros de contexto no enumerados, descartes sin regla, ajustes de tamaño.

Cuantifícalo con dos números:

```
Residuo = 100 % − cobertura de §5
Diferencial declarado = WR que atribuye a su experiencia − WR que atribuye al modelo
```

Cuando alguien dice *"el modelo va al 65 %, pero mi experiencia me da más del 80 %"*, está admitiendo que **su edge publicado no es su edge real**, y esos 15 puntos no viajan contigo. Réstalos de cualquier expectativa antes de valorar si el método merece un peldaño de validación.

---

## 7. Autopsia de la estadística declarada

Siete preguntas por cada porcentaje. Sin respuesta a las cuatro primeras, entra al dossier solo como *"declarado, no verificable"*:

1. **¿Cuántos trades?** "90 %+ en los últimos 31" tiene un IC 95 % ≈ 74–98 %.
2. **¿Qué periodo y qué régimen?** Seis meses de baja volatilidad no son una muestra.
3. **¿In-sample u out-of-sample?** Casi siempre lo primero, casi nunca se dice.
4. **¿Incluye perdedoras y días rojos?**
5. **¿Es condicional?** "Si el IB cierra en la mitad superior, rompe el IB high el 81 %" depende de cuántas veces se cumple la condición.
6. **¿Da dirección, entrada y RR?** Si no, es trivia (`design.md` §3).
7. **¿La definición es la misma que usarías tú?** "Rompe el rango" puede ser mecha, cierre de 1m o cierre de 5m: tres números distintos.

**Trampa del proveedor de estadísticas.** Coger un porcentaje de una herramienta y construir el trade alrededor invierte el orden correcto: la estadística filtra una idea que ya tenías, no la genera. Un 93 % que falla no es mala suerte, es una estadística usada como señal.

---

## 8. Síntesis multi-fuente

Cuando hay varias fuentes, el valor está en la comparación, no en la suma.

### Paso previo obligatorio: independencia

¿Se citan, se retuitean, comparten glosario o citan las mismas herramientas externas? Si dos o más dan positivo, **el conjunto colapsa a una fuente** y su grado es el de la peor evidencia del grupo, no el de la mejor. N traders de acuerdo que se leen entre sí no son N pruebas: son una idea con N altavoces.

### Matriz

Filas = fuentes. Columnas = los 14 campos del spec. Luego separa tres cosas:

- **Invariante** — lo que comparten todas. Candidato a mecanismo real, **pero solo si son independientes**. Con consenso endógeno, la coincidencia no prueba absolutamente nada.
- **Varianza** — dónde difieren: hora exacta, fracción del target, RR, timeframe. **Test potente: si cinco personas usan cinco horas distintas y todas declaran que funciona, entonces la hora no es el edge** — o el edge es estructural y más ancho de lo que cada uno cree, o ninguno tiene edge y todos están leyendo ruido. Ambas lecturas son útiles y ninguna justifica copiar una hora concreta.
- **Contradicción directa** — uno espera el cierre de vuelta dentro del rango, otro entra en el retest sin esperar. No pueden ser ambos el edge. **Esto no se resuelve leyendo: se resuelve con tu propio backtest**, y es una pregunta empírica excelente porque llega ya bien formulada.

Lo que sobrevive a la matriz es una **hipótesis de familia**: el esqueleto invariante, con los parámetros marcados explícitamente como *a determinar sobre mi instrumento*.

---

## 9. Traducción a la realidad de TradeClimb

Ningún parámetro cruza la frontera sin recalcularse.

**a) Instrumento.** El material público disponible es casi todo NQ/ES. Hoy el Chairman opera MNQ en futuros (la mesa de CFDs, casi todo XAUUSD, está en pausa): si la fuente es de otro instrumento o de otra sesión, el ajuste es obligatorio. El oro, cuando vuelva, tiene otra estructura de sesión (Londres pesa mucho más que la apertura de cash US), otra distribución de rango y otro comportamiento en noticias. **Se importa el esqueleto; los parámetros y la evidencia se re-derivan desde cero.**

**b) Vehículo: CFD vs futuros.** El mismo setup en MNQ (comisión fija, spread de 1 tick) y en oro CFD de prop firm (spread variable, y ensanchado justo en la apertura, que es cuando dispara el setup) tiene break-even distinto. Recalcula `c` y el BE neto con `design.md` §4 **antes** de valorar nada: un 1,3R con stop estrecho en oro CFD puede exigir 4 puntos porcentuales más de WR que en futuros.

**c) Huso horario.** Los setups vienen en **ET**. España está normalmente en **ET + 6 h** (9:30 ET = 15:30), pero cae a **ET + 5 h** en dos ventanas al año, cuando EE. UU. y la UE cambian la hora en fechas distintas: de mediados a finales de marzo, y del último domingo de octubre al primer domingo de noviembre. Una alarma fijada en hora local se desplaza una hora en esas semanas. Solución: gráfico en horario de Nueva York, todo definido en ET.

**d) Solapamiento.** Un setup nuevo en la misma franja que su operativa actual no es diversificación: es la misma exposición dos veces (correlación ≈ 1, `shared-canon.md`) y consume una de las 2-3 unidades de atención disponibles. Lo valora tradeclimb-risk, pero se marca aquí.

---

## 10. Dossier

Una fuente por dossier (o uno de síntesis si son varias). Orden fijo:

1. **Veredicto en una línea** — qué es robable y qué no.
2. **Ficha de corpus** (`ingesta.md` §6): grado, conflictos, sesgo, artefactos, independencia.
3. **Versión reconstruida** y por qué esa.
4. **Esqueleto mecánico** en 5-6 pasos, sin números.
5. **Spec candidato** con los 14 campos etiquetados `[D]` / `[I]` / `[?]`.
6. **Falsación**: cobertura %, filtros invisibles descubiertos, casos que no encajan.
7. **Residuo discrecional** con los dos números de §6.
8. **Evidencia declarada**: tabla de claims con su autopsia. Columna final: verificable / declarado / trivia.
9. **Traducción** al instrumento real (hoy MNQ; XAUUSD si se reactiva la mesa de CFDs).
10. **Qué copio / qué no / qué hay que re-derivar** — tres listas cortas.
11. **Entrada en la escalera**: siempre peldaño 0 o 1 de `design.md`. **El backtest de otro no cuenta como el tuyo, ni aunque la fuente sea grado A.**

---

## 11. Red flags

- Prisa por probar el método. La estrategia lleva ahí meses; la urgencia es del contenido, no del mercado.
- Adoptar varias fuentes a la vez → Frankenstein sin mecanismo, imposible de atribuir cuando falle.
- Copiar el playbook completo de alguien (una estrategia por franja del día). Eso es su capacidad de atención, no la tuya.
- Justificar la adopción por sus resultados en lugar de por el mecanismo.
- Copiar el RR fijo. El RR óptimo depende de la distribución de tu instrumento y de tus costes, no de su preferencia.
- Confundir transparencia con edge. Un trader honesto que documenta 21 meses hasta su primer payout está siendo honesto sobre la dificultad, no demostrando un método.
- Reconstruir con cobertura baja y presentarlo como "su estrategia". Si es el 45 %, es tu estrategia inspirada en él — y entonces no tiene ni su evidencia ni la tuya.
