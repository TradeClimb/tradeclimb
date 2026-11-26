# Mejorar, mezclar y poner en funcionamiento

Cola del objetivo 1: una estrategia ya validada se mejora, o se combina con lo que hay en el playbook, o se despliega. Cargar tras `backtest.md`.

---

## 1. Versionado — la regla que protege todo lo demás

**Cualquier cambio de reglas o de parámetros crea una versión nueva. No se edita la anterior, y la evidencia NO se hereda.**

Sin esto es imposible ver si te estás sobreajustando poco a poco: veinte "pequeñas mejoras" seguidas, cada una plausible, producen una estrategia ajustada al histórico que nadie ha validado nunca. El historial de versiones es el único registro que lo delata.

Cada versión guarda: qué cambió, por qué (el mecanismo, no el resultado), qué evidencia tenía la anterior, y qué evidencia tiene la nueva desde cero.

---

## 2. Jerarquía de mejoras por riesgo de sobreajuste

De más segura a prohibida. **Agota las de arriba antes de tocar las de abajo** — casi todo el mundo empieza por el nivel 5, que es el único que no funciona.

| Nivel | Tipo de mejora | Riesgo | Qué exige |
|---|---|---|---|
| 1 | **Reducir coste**: mejor broker, spread más estrecho, stop menos ajustado que baja `c` | Ninguno | Nada. No toca la señal. Es la mejora más rentable y la que nadie hace |
| 2 | **Ejecución**: tipo de orden, hora de corte, tiempo máximo en posición | Bajo | Re-correr, sin ventana nueva |
| 3 | **Gestión**: parciales, break-even, trailing | Medio | Compararlo contra no hacer nada. El BE prematuro suele empeorar la expectancy |
| 4 | **Filtro nuevo con mecanismo nombrado** (régimen, exclusión de eventos) | Alto | +30 trades de muestra exigida y OOS limpio (`design.md` §6) |
| 5 | **Retocar un parámetro ya optimizado** | Prohibido | Ventana out-of-sample nueva. Sin ella no es mejora, es ajuste de curva |

**Cambiar el trigger de entrada no es una mejora: es una estrategia distinta.** Entra por el peldaño 1, con su propia ficha.

**Test de toda mejora:** tiene que sobrevivir a un out-of-sample que aún no hayas usado. Si ya no te queda OOS limpio, no puedes demostrar que has mejorado nada — consigue datos nuevos o deja la estrategia como está.

Señal de alarma: "añado un filtro y el WR sube del 55 % al 72 %" con la muestra reducida de 120 a 34 trades. Eso es **peor** estrategia, no mejor: has cambiado un edge medible por uno indemostrable.

---

## 3. Mezclar: dos operaciones distintas que la gente confunde

### a) Fusión de reglas — casi siempre mala idea

Coger el filtro de A, el target de B y el stop de C. Suena a lo mejor de cada casa; es **sobreajuste garantizado**: estás eligiendo componentes por su resultado histórico, que es la definición de data-mining.

Solo es legítima si **cada pieza importada tiene mecanismo propio y explicable en el contexto nuevo**, y aun así el resultado es una estrategia nueva que entra por el peldaño 1 sin heredar nada. Si no puedes decir por qué el filtro de A debería funcionar sobre el trigger de B, no lo mezcles.

### b) Cartera — la forma normal de combinar

Operarlas en paralelo, cada una con sus reglas intactas. No toca nada, no crea sobreajuste, y se decide con el test de abajo.

---

## 4. Test de aportación marginal — el análisis previo

**Una estrategia nueva no entra al playbook por ser buena. Entra por aportar algo que el playbook no tiene.** Este es el filtro, y hay que correrlo antes de gastar tiempo en integrarla.

```bash
python assets/combine.py trades_nueva.csv trades_existente1.csv trades_existente2.csv
```

Toma los CSV de trades que genera `backtest.py --trades-csv` y calcula:

- **Correlación de las series diarias de R.** Es la métrica que manda. Por encima de ~0,6 es la misma exposición con otro nombre: la rechazas aunque sea rentable, porque duplica el riesgo sin duplicar el edge.
- **Solapamiento de ventana horaria.** Dos setups en la misma franja no son diversificación: sus trades se correlacionan por régimen intradía aunque la señal sea distinta.
- **Δ expectancy y Δ peor drawdown de la cartera** con y sin la candidata. Lo que buscas normalmente no es más expectancy: es **menos drawdown para la misma expectancy**. Una estrategia mediocre que reduce el DD combinado vale más que una buena que lo empeora.
- **Días con trade simultáneo**, que es exposición concurrente real.

**Veredicto:** entra solo si (correlación baja) **y** (no solapa ventana o sí solapa pero baja el DD) **y** (cabe en la capacidad de atención del canon, 2-3 unidades). Si no cumple, se archiva con la razón — y no se vuelve a mirar hasta que cambie el playbook.

Lo que este test **no** decide: el sizing y los límites, que son de tradeclimb-risk.

---

## 5. Poner en funcionamiento

Requisitos para pasar a cuenta real, todos, sin excepción:

1. Peldaños 1-5 superados con la evidencia registrada en la ficha.
2. `c` confirmado con fills reales del peldaño 5, no estimado.
3. **Criterio de muerte escrito**, calculado sobre WR adverso (~régimen malo), no sobre el declarado.
4. Test de aportación marginal pasado si ya hay algo en el playbook.
5. Ficha de 14 campos completa, sin `[?]`.
6. Entrada en el playbook con fecha, versión y fecha de revisión.
7. Propuesta al CEO para la hoja Decisiones (Drive · Dirección), con revisión 30/60/90d.

Y la regla de capacidad: **una sola estrategia en validación a la vez.** Una persona. Si hay dos en peldaño 2-4 simultáneamente, ninguna se está validando bien.
