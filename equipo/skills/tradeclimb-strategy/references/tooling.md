# Herramientas de investigación de estrategias

Qué hay conectado, qué NO, y cómo usarlo sin producir números falsos.

---

## 1. Qué datos existen realmente

| Fuente | Qué da | Qué NO da |
|---|---|---|
| **TradingView MCP** (solo si el arnés lo tiene conectado y TradingView Desktop está abierto con CDP; compruébalo con `tv_health_check`) | Precio, indicadores, Pine, strategy tester, replay, capturas | Nada del histórico real del usuario |
| **App TradeClimb** (`http://localhost:4100/api`) | Cada trade real (`/trades?account=<id>`: entrada, salida, cantidad, `netPnl`), el estado de cada cuenta (`/accounts`), las reglas por plan (`/plans`) y el dinero (`/movements`). Ver `shared-canon.md` §2 | Precio ni gráficos. Lo que el trader no haya operado |
| **TraderSync MCP** (hoy no está conectado en ningún arnés; si se conecta: solo tres endpoints) | Métricas por hora, listado de portfolios, usuarios | **Detalle trade a trade.** Para eso, la app |
| **`Documents\TradeClimb\Mesa\Datos\Tradovate`** | Los CSV diarios exportados de Tradovate (copia de lo importado) | Nada que no esté ya en la app |

**Consecuencia operativa:** cualquier veredicto que necesite la distribución de trades reales sale de la app. Si faltan días o la API no responde, dilo en la línea 1. Nunca reconstruyas estadística de trading desde la contabilidad ni desde métricas agregadas.

---

## 1b. Herramientas de ingesta de fuentes

Para construir el corpus (`ingesta.md`):

- **Perfiles y hilos de X**: navegador. Timeline completo del perfil, con scroll, no búsqueda. Coste cero, sin API. Algunos perfiles imponen rate limit y obligan a caer a búsqueda — **anótalo, porque sesga la muestra**.
- **PDFs y cursos**: skill `pdf`.
- **Capturas de gráficos**: se leen directamente. Extraer símbolo, timeframe, fecha, niveles y entrada/stop/target.
- **Código Pine ajeno**: `pine_analyze`, y `pine_check` / `pine_compile` si se quiere ejecutar.
- **Exports de Discord/Telegram y CSVs**: leer el fichero.

Guarda el corpus como un fichero de trabajo (fecha, tipo de artefacto, contenido) antes de reconstruir. Sin corpus persistido no se puede auditar la reconstrucción después.

## 2. TradingView MCP — arranque

`tv_health_check` es siempre la primera llamada. Si TradingView Desktop no está abierto con CDP, devuelve exactamente:

```
CDP connection failed after 5 attempts: fetch failed
hint: TradingView is not running with CDP enabled. Use the tv_launch tool to start it automatically.
```

Entonces: `tv_launch` (abre una ventana en el escritorio del usuario — **avísale antes**, no lo lances en silencio a mitad de otra conversación), y repetir el health check.

Después, `chart_get_state` para saber símbolo, timeframe e indicadores activos antes de tocar nada. Configuración base para investigar setups de sesión US: **poner el gráfico en horario de Nueva York** y definirlo todo en ET (evita el desfase de husos de `distill.md` §9c).

---

## 3. Lectura de datos sin quemar contexto

- `data_get_ohlcv` **siempre con `summary=true`** salvo que necesites barras individuales. Sin el flag devuelve todo el buffer.
- `quote_get` para el snapshot de precio.
- `data_get_study_values` para valores actuales de los indicadores visibles.
- Indicadores Pine que dibujan niveles: `data_get_pine_lines`, `data_get_pine_labels`, `data_get_pine_tables`, `data_get_pine_boxes`. **Con `study_filter` apuntando al indicador por nombre**, y el indicador tiene que estar visible.
- `chart_manage_indicator` exige el **nombre completo** ("Relative Strength Index", no "RSI").
- `pine_get_source` puede devolver cientos de KB en scripts complejos: no lo llames salvo que vayas a editar.

---

## 4. Backtest — Pine de investigación

Cadena: `pine_new` → `pine_set_source` → `pine_smart_compile` → `pine_get_errors` si falla → `data_get_strategy_results` (métricas agregadas) y `data_get_trades` (lista de operaciones) → `capture_screenshot` con región `strategy_tester`.

Reglas de higiene, porque el strategy tester miente si se lo permites:

- **Comisión y slippage puestos a mano y a valores reales**, nunca a cero. Sin esto el peldaño 2 de la escalera no cuenta.
- **Cuidado con el look-ahead**: nada de `request.security` sin `lookahead_off`, ni decisiones tomadas con el cierre de la vela en la que entras.
- **Los stops intrabarra no se resuelven** con precisión en TF alto. Si el stop y el target caben en la misma vela, el tester elige y suele elegir bien para ti. Baja el timeframe o asume que el resultado es optimista.
- Anota el nº de trades del tester: si es menor que la muestra exigida en `design.md` §4, el resultado es "insufficient data", no un resultado.
- Este Pine es **desechable**. El de producción lo escribe tradeclimb-cto.

`batch_run` sirve para el test de robustez: la misma lógica sobre varios símbolos y timeframes de un tirón. Un edge que solo aparece en una combinación es sospechoso (guarda 2 y 5 de `design.md` §6).

---

## 4b. Falsación de una reconstrucción ajena

Para verificar un spec reconstruido contra los trades publicados de la fuente (`distill.md` §5):

`chart_set_symbol` + `chart_set_timeframe` → `chart_scroll_to_date` a la fecha del trade → comprobar si la regla dispara ahí. Para ver el día como él lo vio, sin conocer el desenlace, `replay_start` en esa fecha y avanzar con `replay_step`.

**El barrido de días que él NO publicó es igual de importante**: recorre las fechas intermedias y anota los setups que la regla habría generado. Ahí aparece el filtro invisible.

## 5. Replay — el test honesto de un setup discrecional

Es el único modo de validar la capa que el backtest no puede medir. Herramientas: `replay_start`, `replay_step`, `replay_trade`, `replay_status`, `replay_stop`, `replay_autoplay`.

**Protocolo, y el protocolo es lo que hace que valga:**

1. Las reglas escritas **antes** de empezar, completas (los 14 campos). Si se cambian a mitad, la sesión se descarta.
2. Fecha de inicio elegida sin mirar lo que pasó después.
3. Avanzar con `replay_step` barra a barra. **Nunca hacia la derecha del punto de replay, nunca `autoplay` en una zona de decisión.**
4. Cada trade se registra al tomarlo: hora, entrada, stop, target, y por qué cumple la regla. Los "casi" también se anotan.
5. Mínimo 30 trades para que la sesión cuente como peldaño 4.
6. Al cerrar: comparar con el backtest. Divergencia grande = el residuo discrecional es mayor de lo declarado, o las reglas no son operables en tiempo real.

Sesgo residual conocido: en replay se conoce el régimen general del periodo y no hay dinero ni fatiga. El replay valida la **operabilidad de las reglas**, no la disciplina.

---

## 6. Otras piezas útiles

- `draw_shape` (horizontal_line, rectangle) para marcar los niveles del setup y auditarlos visualmente; `draw_clear` al terminar para no dejar el gráfico del usuario sucio.
- `alert_create` para los triggers de una estrategia ya validada — **definidos en ET** (`distill.md` §9c).
- `capture_screenshot` regiones `full`, `chart`, `strategy_tester`. Una captura del tester vale más que transcribir sus métricas.
- `symbol_search` / `symbol_info` antes de asumir el ticker de un CFD de oro: varía por broker y el histórico también.

**Al terminar una sesión de investigación**, deja el gráfico como lo encontraste: `replay_stop`, quitar indicadores añadidos, `draw_clear`. Es su entorno de trabajo real.
