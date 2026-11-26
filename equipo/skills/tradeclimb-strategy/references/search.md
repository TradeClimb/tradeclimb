# Búsqueda activa de estrategias

Objetivo 2: salir a buscar estrategias contrastadas que **no** estén ya en el playbook y que puedan aportar. Lo que se encuentre entra por `ingesta.md` → `distill.md` → `design.md`. Esto no sustituye a nada de eso: solo llena la cola.

---

## 0. Antes de buscar: análisis de hueco

**Buscar sin haber definido el hueco es coleccionar, no investigar.** Mira el playbook actual y escribe qué falta, en estos términos:

- **Franja horaria** descubierta (¿solo operas la apertura US? ¿qué pasa con Londres, que en oro pesa más?).
- **Dirección de la lógica**: si todo lo que tienes es reversión a la media, un edge de continuación diversifica de verdad; otro de reversión no.
- **Régimen**: ¿qué tienes para volatilidad alta? ¿Y para rango muerto?
- **Horizonte**: todo intradía de minutos, o hay hueco para swing de 1-3 días.
- **Instrumento**: hoy MNQ en futuros (XAUUSD en CFDs, en pausa); ¿hay algo que solo funcione en otro instrumento?

El hueco es el criterio de búsqueda. Un candidato que no lo llena se descarta aunque sea excelente — lo dice el test de aportación marginal de `improve.md` §4, y es más barato aplicarlo antes de investigarlo que después.

---

## 1. Dónde buscar, ordenado por densidad de evidencia

No por volumen. La fuente con más material es la que menos evidencia tiene por hora invertida.

| Prioridad | Dónde | Por qué |
|---|---|---|
| 1 | **Literatura cuantitativa y de microestructura** (SSRN, journals, papers de anomalías intradía) | Muestras largas, método explícito, revisión. Es la única categoría donde alguien intentó refutar el hallazgo |
| 2 | **Investigación de exchanges y de mesas institucionales** (CME, ICE, informes de estructura de sesión) | Datos que nadie más tiene; describen mecanismo, no señales |
| 3 | **Código público con backtest reproducible** (GitHub, cuadernos) | Artefacto ★★★★★ de `ingesta.md`: reglas completas, sin residuo discrecional |
| 4 | **Libros y material antiguo** | Contraintuitivo pero cierto: lo que sigue publicándose 20 años después ha sobrevivido a más intentos de refutación que lo que se publicó el mes pasado |
| 5 | **Comunidades con track record verificable** | Útiles si publican trades con timestamp, incluidas las pérdidas |
| 6 | **Redes sociales** | La peor densidad de evidencia y donde todo el mundo busca. Alto volumen, casi todo grado C-D |

---

## 2. Qué buscar: mecanismos, no rentabilidades

Buscar "estrategia rentable" devuelve marketing. Buscar el **mecanismo** devuelve investigación. Términos que apuntan a mecanismo:

- Estructura de sesión: *intraday momentum*, *opening range*, *overnight vs intraday returns*, *close-to-open gap statistics*, *time-of-day effects*, *lunchtime lull*.
- Comportamiento: *stop-run / liquidity sweep*, *failed breakout*, *first-touch reaction*, *round number effects*.
- Volatilidad: *volatility clustering*, *range expansion after compression*, *realized vs implied*.
- Flujo: *order flow imbalance*, *dealer gamma*, *option expiry effects*.
- **Específico de oro**: *London AM/PM fix*, *COMEX open*, correlación con tipos reales y DXY, comportamiento en datos macro US.

---

## 3. El embudo — cuatro preguntas antes de invertir una hora

Cada candidato pasa esto en orden. Falla una, se descarta y se anota por qué.

1. **¿Hay un mecanismo nombrable?** Si solo hay un porcentaje, es especulación (`design.md` §3).
2. **¿Aplica a mi instrumento y mi sesión?** Un efecto de apertura de cash US sobre índices no se hereda a oro.
3. **¿Llena el hueco de §0?** Si duplica lo que ya tienes, no entra aunque funcione.
4. **¿La evidencia es de categoría alta?** (`ingesta.md` §1). Si es todo declarativo, va al final de la cola, no a la basura — pero al final.

Lo que sobrevive va a una **cola priorizada**, no a ejecución inmediata: una sola estrategia en validación a la vez.

---

## 4. La advertencia que hay que decir en voz alta

"Estrategia contrastada y rentable disponible en internet" es casi una contradicción. Lo que se publica gratis y funciona tiende a degradarse cuando se satura; lo que se vende rara vez funciona; y lo que sí sobrevive a la publicación es lo que tiene **mecanismo estructural**, porque su causa no desaparece al conocerse: la apertura de cash sigue existiendo aunque todo el mundo sepa que existe.

De ahí la regla de esta fase: **filtra por mecanismo, no por rentabilidad declarada.** Un efecto estructural con retorno modesto y bien documentado vale más que un método con 80 % de WR declarado y sin causa.

Y lo de siempre: por muy buena que sea la fuente, su backtest no cuenta como el tuyo. Todo entra por el peldaño 0-1.

---

## 5. Salida de esta fase

```
COLA DE CANDIDATOS — <fecha>       Hueco definido: <cuál>

#  Candidato          Mecanismo            Fuente/grado   Llena hueco   Evidencia   Siguiente paso
1  <nombre>           estructural          paper / A      sí            alta        ingesta.md
2  ...
DESCARTADOS: <candidato — motivo en media línea>
```

Los descartados se guardan con su motivo. Evita volver a investigar lo mismo dentro de seis meses.
