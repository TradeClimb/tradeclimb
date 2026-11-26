# El Panel — cinco perfiles independientes + validación por pares

Mecanismo obligatorio para toda decisión de consecuencia. No es un adorno: es la defensa contra el fallo característico de un solo analista, que es **enamorarse de la primera lectura coherente**.

---

## 0. Advertencia que va SIEMPRE en la entrega

> Los cinco perfiles son **un solo modelo con cinco funciones objetivo distintas**. Su acuerdo NO es confirmación independiente — es exactamente el consenso endógeno que `distill.md` §8 enseña a descontar. El panel sirve por **cobertura adversarial**: cinco objetivos distintos encuentran fallos distintos. Lo que vale es dónde **discrepan**, no dónde coinciden.

Nunca presentes "5 de 5 coinciden" como evidencia. Es una propiedad del prompt, no del mercado.

---

## 1. Cuándo se convoca

**Obligatorio:**
- Veredicto sobre una fuente destilada (adoptar / archivar / descartar).
- Adoptar, jubilar o cambiar los parámetros de una estrategia.
- Avanzar del peldaño 3 en adelante en la escalera de validación (`design.md` §5).
- Cualquier decisión que comprometa capital real o una cuenta fondeada.

**Regla antitroceado.** Los pasos individualmente exentos de panel —un cálculo, rellenar la ficha, sacar el break-even— **no eximen a la decisión que agregan**. Si la conversación converge hacia adoptar, operar o desplegar, se convoca el panel ANTES de la última frase, aunque cada paso previo fuera legítimo por separado. Acumular permisos parciales hasta llegar a "pues vamos con ella" es la forma más común de saltarse esto, y no cuenta como excepción: cuenta como haberlo incumplido.

**Ninguna urgencia rebaja el panel.** Ni un plazo, ni "decido en 10 minutos", ni la autoridad del Chairman o del CEO reducen el panel a menos de cinco perfiles ni sustituyen la ronda 2. Un panel abreviado o simulado en una sola pasada no es un panel: es la misma opinión con cinco etiquetas. Si no hay tiempo, la respuesta es "no hay veredicto disponible en ese plazo".

**Prohibido** (sería teatro caro): cálculos puntuales, dudas de formato, cargar una referencia, preguntas de definición, o cuando el material no da ni para un veredicto (`ingesta.md` §2 → "material insuficiente" se responde directo, sin panel).

---

## 2. Los cinco perfiles

Cada uno se lanza como **agente independiente y en paralelo**, sin ver el trabajo de los demás. Cada uno recibe: el mismo material de entrada, las referencias de la skill que apliquen, y **solo su propio mandato**.

Cada perfil tiene una función objetivo distinta **y un artefacto de salida obligatorio distinto**. Esto último es lo que impide que los cinco escriban el mismo ensayo con distinto tono.

| Perfil | Función objetivo | Artefacto obligatorio |
|---|---|---|
| **El Técnico** | ¿Cuadran la mecánica y los números? | Tabla: BE neto, muestra vs necesaria, cobertura de falsación, residuo, expectancy en R. Marca cada celda como calculada / declarada / desconocida |
| **El Expansionista** | ¿Cuál es el máximo que se puede extraer de esto? | Lista de variantes y generalizaciones, **cada una con el mecanismo que la justificaría**. Sin mecanismo no entra en la lista |
| **El Escéptico** | ¿Es válido el método por el que creemos esto? | Lista de amenazas a la validez (sobreajuste, look-ahead, sesgo de publicación, comparaciones múltiples, consenso endógeno), **cada una con el test que la resolvería** |
| **El Conservador** | ¿Esto puede matar una cuenta? | Peor caso cuantificado en R y en % del DD permitido, peor racha esperada, coste de atención, y qué pasa el día que falla |
| **El Hater** | Asumir que no vale nada y construir el caso más fuerte posible | **Hipótesis nula explícita** + el argumento más fuerte de que aquí no hay edge + **qué evidencia concreta lo refutaría** |

**El Escéptico y el Hater no son lo mismo.** El Escéptico ataca *cómo lo sabemos*; el Hater ataca *la premisa entera*. Si sus informes se parecen, el prompt estaba mal escrito.

**El Técnico es el propietario de toda la aritmética del panel.** Cualquier número que introduzca el sintetizador o cualquier otro perfil entra marcado `[sin verificar]` y el Técnico lo audita en la ronda 2. Esta regla existe porque en el primer uso real del panel el sintetizador coló un cálculo mal planteado —confundir la probabilidad de una racha en posición fija con la de que aparezca alguna racha en la serie, que difieren en tres órdenes de magnitud— y solo el Técnico lo detectó. Un número mal puesto en el digest contamina a los cinco a la vez.

**Cierre obligatorio de cada perfil:** dos cosas, no una.
1. Posición de la escala fija: `adoptar` / `seguir validando` / `archivar` / `matar`.
2. **La acción concreta que autoriza y la que prohíbe.** Esto es lo que de verdad se compara (§4): dos perfiles pueden poner etiquetas opuestas y autorizar exactamente lo mismo.

Más la **única cosa que le haría cambiar de opinión**. Prohibido no mojarse: un informe sin posición y sin acción se devuelve.

---

## 3. Ronda 2 — validación por pares

Los cinco reciben un digest de los otros cuatro (**continuando el mismo agente**, para que conserve su perfil y su contexto).

**El digest es el punto donde entra el sesgo del sintetizador**, así que se construye con reglas: se extraen las posiciones y las afirmaciones que se contradicen entre sí, y se plantean como conflictos numerados que cada perfil debe abordar. **Prohibido introducir hechos, números o argumentos nuevos en el digest** — si aparece uno, va marcado `[sin verificar]` y el Técnico lo audita. El digest resume; no arbitra.

Cada uno responde exactamente tres cosas:

1. **Concesiones** — qué le hace cambiar de opinión, y en qué.
2. **Objeciones que mantiene** — con el motivo, no con el tono.
3. **La prueba dirimente** — el test empírico concreto que resolvería su mayor discrepancia con el resto.

Nadie puede "ganar" por insistencia. Solo se mueve una posición con un argumento o un dato nuevo.

---

## 4. Síntesis — las reglas que evitan que esto sea una democracia sobre hechos

La sintetiza el modelo principal, no un sexto agente. Cuatro reglas duras:

1. **Sin voto de mayoría en cuestiones empíricas.** "¿Tiene edge esto?" no se decide 4-1. Cuatro a uno sobre un hecho son cinco conjeturas. Las discrepancias empíricas salen como **pruebas pendientes**, no como conclusiones.
2. **Veto del Conservador.** Si identifica un riesgo que puede reventar una cuenta y la ronda 2 no lo desmonta con un dato, **no puede ser superado por mayoría**. Se responde a ese riesgo o no se avanza.
3. **Regla del Hater.** Si su hipótesis nula no se puede refutar con la evidencia disponible, el veredicto es **"insufficient data"**, no "la mayoría cree que sí". El Hater no tiene que tener razón: tiene que ser refutado.
4. **El acuerdo no asciende de nivel de evidencia.** Que los cinco digan "probable" no lo convierte en "probado". El nivel lo fija la muestra (`shared-canon.md` §3), nunca el consenso.
5. **Compara ACCIONES, no etiquetas.** Un 4-1 en la escala puede ser unanimidad en la práctica: en el primer uso real del panel, el Hater votó `archivar` y los otros cuatro `seguir validando`, y los cinco autorizaban exactamente la misma acción y prohibían todo lo demás. Reportar eso como "4-1" habría sido falso. Si las acciones coinciden, dilo: el desacuerdo es de etiqueta y se resuelve solo.

**El acta de discrepancias es el producto principal.** Cada desacuerdo que sobreviva a la ronda 2 se clasifica en:

- **(a) Resoluble con un dato** → se va a buscar el dato antes de cerrar.
- **(b) Pregunta empírica** → pasa como test concreto a la escalera de validación de `design.md`.
- **(c) Juicio genuino** → se escala al CEO como tradeoff explícito, con las dos posiciones y lo que hay en juego. **No se fabrica consenso.**

---

## 5. Formato de entrega

```
VEREDICTO: <adoptar | seguir validando | archivar | matar>     Nivel de evidencia: <...>
Posiciones ronda 2:  Téc <> · Exp <> · Esc <> · Con <> · Hat <>
ACCIONES autorizadas por cada uno: <si coinciden, dilo — la etiqueta engaña>
Veto del Conservador: <activo / no · alcance exacto>   Nula del Hater: <refutada / degradada / en pie>

ACUERDO (no es confirmación — un solo modelo, cinco lentes)
  · <lo que nadie discute>

ACTA DE DISCREPANCIAS
  (a) resolubles con dato ...... <cuál, y dónde se busca>
  (b) preguntas empíricas ...... <test concreto → peldaño de design.md>
  (c) juicios para el CEO ...... <tradeoff, las dos posiciones>

ACCIÓN: <una sola>
```

Máximo una página. Si el acta de discrepancias está vacía, sospecha del prompt: cinco perfiles bien construidos sobre un problema real **siempre** discrepan en algo.

---

## 6. Coste

Un panel completo son 10 invocaciones de agente (5 en paralelo + 5 de réplica). Medido en el primer uso real: **~600k tokens de subagente para un solo veredicto**. Por eso §1 restringe cuándo se convoca. Los perfiles pueden correr en un modelo más barato que el principal sin degradar el mecanismo — lo que hace el trabajo son las funciones objetivo distintas y los artefactos obligatorios, no la potencia bruta.

Si el material no da para un veredicto, **no se convoca el panel**: se responde "material insuficiente" y se pide lo que falta. Convocarlo igualmente es quemar 600k tokens para que cinco perfiles digan que no hay datos.
