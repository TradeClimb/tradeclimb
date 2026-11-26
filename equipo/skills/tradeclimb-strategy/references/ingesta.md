# Ingesta de fuentes — de material crudo a corpus

Cargar en cuanto el usuario pase una fuente: un perfil de X, un vídeo, un PDF, un export de Discord, capturas, un script. El objetivo de esta fase **no es entender la estrategia**: es construir un corpus fechado y clasificado sobre el que se pueda hacer ingeniería inversa (`distill.md`). Si te saltas esto y lees "en diagonal", reconstruirás lo que el trader *dice* que hace en vez de lo que hace.

---

## 1. Jerarquía de valor del artefacto

Los artefactos NO valen lo mismo, y la jerarquía es casi la inversa de la que usa la gente:

| Valor | Artefacto | Por qué |
|---|---|---|
| ★★★★★ | **Código** (Pine, Python, EA) | Reglas completas, cero residuo discrecional por definición |
| ★★★★★ | **Llamadas en tiempo real** (Discord/Telegram con timestamp anterior al resultado) | Sin sesgo de publicación retrospectiva: publicó antes de saber si ganaba |
| ★★★★ | **Tabla o export de trades** con fecha, hora, entrada, stop, salida | Verdad de campo directa |
| ★★★ | **Recaps con fecha y gráfico** | Ejemplos etiquetados. Sesgados hacia ganadoras (§4) |
| ★★ | **Reglas declaradas** (vídeo largo, hilo "mi estrategia completa") | Idealizadas. Hipótesis, no hechos |
| ★ | **Estadísticas declaradas** | Sin muestra ni periodo, no verificables (`distill.md` §7) |
| ☆ | **Filosofía, citas de Mark Douglas, mentalidad** | Cero valor de reconstrucción. No lo cites en el dossier |

**Consecuencia:** si una fuente solo aporta artefactos de ★★ para abajo, no hay ingeniería inversa posible. Dilo en la línea 1 y pide material de las categorías altas antes de gastar tiempo.

---

## 2. Corpus mínimo viable

Para reconstruir reglas hacen falta **~20 trades fechados** de la misma versión de la estrategia (`distill.md` §2). Por debajo de eso puedes describir el método, no reconstruirlo — y hay que decirlo con esas palabras: *"esto es una lectura de sus reglas declaradas, no una reconstrucción verificada."*

Si el material que te pasan no llega, tres salidas honestas:
1. Pedir más artefactos de las categorías altas.
2. Reconstruir solo el esqueleto (capa 1) y marcar todos los parámetros como desconocidos.
3. Decir que la fuente no da para más.

**Nunca rellenes los huecos con lo que sería razonable.** Un parámetro inventado que parece sensato es indistinguible de uno real en el dossier, y contamina todo lo que venga después.

---

## 3. Extracción por tipo de fuente

**X / Twitter.** Timeline completo del perfil, no búsqueda. La búsqueda devuelve lo que tuvo engagement — sesgo directo hacia ganadoras y hacia hilos virales. Algunos perfiles tienen rate limit y obligan a ir por búsqueda: **cuando pase, anótalo en el corpus**, porque cambia el sesgo de toda la muestra. Registra el rango temporal cubierto y el nº de posts extraídos. Las imágenes de gráfico se leen y se transcriben (símbolo, timeframe, fecha visible, niveles dibujados, entrada/stop/target).

**YouTube / vídeo.** Transcripción. Separar por tipo: los vídeos de "mi estrategia completa" dan reglas declaradas; los recaps diarios dan trades. Anotar el timestamp del minuto donde se enuncia cada regla — hará falta para resolver contradicciones.

**Discord / Telegram.** Export del canal. Prioriza los **call-outs en vivo** frente a los recaps del día siguiente: un mensaje publicado antes de conocer el resultado es la evidencia más limpia que existe fuera del código. Filtra el ruido social.

**PDF, curso, libro.** Skill `pdf`. Da reglas idealizadas y completas, casi nunca trades reales. Alta cobertura, baja verificabilidad: marca todo como *declarado*.

**Capturas de gráfico sueltas.** Extraer símbolo, timeframe, fecha, niveles, entrada/stop/target. **Una captura sin fecha legible no sirve para falsación** — no la metas al corpus, pídela con fecha.

**Código (Pine, Python, EA).** El mejor caso: la especificación ya existe. `pine_analyze` para leerlo. Aun así hay que auditarlo con la higiene de `tooling.md` §4 (look-ahead, comisiones, resolución intrabarra) antes de creerse sus resultados.

**Sitios de estadísticas y herramientas de terceros.** Si la estrategia depende de consultar probabilidades en una herramienta, el objeto de estudio pasa a ser la herramienta: qué define exactamente como "ruptura", con qué muestra, y qué régimen cubre.

---

## 4. Sesgo de publicación (aplicar SIEMPRE al cerrar el corpus)

Casi todo el material público está sesgado hacia ganadoras. Antes de pasar a la reconstrucción, mide el sesgo:

```
WR del corpus  vs  WR que la fuente declara
```

Si el corpus da 90 % y él declara 65 %, **faltan aproximadamente 1 de cada 4 trades y son todos perdedores**. Ajustar reglas a ese corpus produce una regla sobreajustada a sus mejores días.

Contramedida: **reconstruye sobre ventanas completas, no sobre su mejor racha.** Busca un mes en el que publicara día a día, incluidos los rojos, y usa ese mes. Un mes honesto vale más que un año de highlights.

Marca en el corpus qué periodos son completos y cuáles son selectivos. La reconstrucción solo se hace sobre los completos.

---

## 5. Triage de la fuente (decidir cuánto esfuerzo merece)

### Grado

| Grado | Qué la define | Uso permitido |
|---|---|---|
| **A** | Publica **cada** trade con timestamp y resultado, incluidas rachas de pérdidas y drawdowns | Corpus utilizable como verdad de campo |
| **B** | Reglas completas gratis + backtest reproducible con nº de trades, periodo y max DD | Reglas como material de trabajo; resultados como hipótesis |
| **C** | Reglas publicadas pero resultados selectivos, o producto de pago, o afiliación | Solo la estructura mecánica. Cero peso a sus estadísticas |
| **D** | Capturas de ganadoras, sin reglas, vende algo | No se destila humo. Dilo y para |

Señal de calidad más fiable que cualquier resultado: **¿publica el mes malo con el mismo detalle que el bueno?**

### Escáner de conflicto de interés

Ejecutar **antes** de leer una sola regla:

- Códigos de afiliado y enlaces `ref=` / `?afmc=` a prop firms — gana cuando compras un challenge, no cuando apruebas.
- "No vendo nada" con enlaces de afiliado activos. La contradicción es el dato: descarta también todo lo demás que declare.
- Sorteos que exigen seguir + like + repost. Objetivo de audiencia, no de expectancy.
- Colaboración comercial con el proveedor de datos que sustenta su edge: entonces la estrategia es publicidad de esa herramienta.
- Meta declarada en seguidores.
- Cursos, señales, indicadores de suscripción.

Un conflicto **no invalida las reglas mecánicas** —pueden ser buenas— pero anula el valor probatorio de sus resultados y baja la fuente a grado C automáticamente.

**Ningún grado autoriza a operar el método.** Una fuente A ahorra la pregunta "¿esto es real?"; no ahorra un solo peldaño de la escalera de validación.

---

## 6. Ficha de corpus (se entrega antes de reconstruir)

```
FUENTE: <handle / nombre>          Grado: A/B/C/D
Método de extracción: <timeline completo | búsqueda | transcripción | export | PDF>
Rango temporal: <desde> → <hasta>       Artefactos: <n>
  código <n> · llamadas en vivo <n> · trades tabulados <n> · recaps <n> · reglas <n> · stats <n>
Conflictos de interés: <lista o "ninguno detectado">
Instrumentos: <>                        Versiones detectadas: <n>  (ver distill.md §2)
Periodos completos (usables): <>        Periodos selectivos (excluidos): <>
Sesgo de publicación: WR corpus <%> vs declarado <%>  →  faltan ~<n> perdedoras
Trades fechados utilizables: <n>   →   ¿≥20? sí/no
VEREDICTO DE INGESTA: reconstruible | solo esqueleto | material insuficiente
```

### Qué se ejecuta en cada veredicto

| Veredicto | Pasos de `distill.md` que se corren | Qué se entrega |
|---|---|---|
| **reconstruible** (≥20 trades fechados de una misma versión) | §2 a §10, completo, con falsación | Dossier de 11 puntos, con cobertura % |
| **solo esqueleto** (reglas declaradas, sin trades fechados) | §2 versiones · §4 spec con casi todo `[?]` · §7 autopsia de sus estadísticas · §9 traducción. **Se saltan §3 y §5**: sin trades no hay tabla ni falsación | Dossier parcial, cobertura declarada como **0 %**, y el spec entra en el peldaño 0-1 como hipótesis propia, no como reconstrucción |
| **material insuficiente** | Ninguno | Una línea diciendo qué falta y qué artefacto habría que conseguir. Sin panel |

**"Solo esqueleto" no significa "no hay respuesta útil".** La autopsia de §7 sí es ejecutable con estadísticas declaradas y produce un veredicto acotado y trazable (break-even neto frente al WR que afirma, tamaño de muestra, IC). Lo que no se puede es llamar a eso una reconstrucción verificada.
