"""
PLANTILLA — copia este fichero para una estrategia nueva.

El harness (backtest.py) se encarga de: sesiones, ejecucion de ordenes, gestion
barra a barra, costes, ambiguedad intrabarra, metricas, IS/OOS y barridos.
Tu solo describes CUANDO hay senal y donde van stop y target.

Contrato — tres cosas:

  PARAMS   dict con los parametros y sus valores por defecto. El tipo del valor
           por defecto determina como se castea desde --set.

  START(P) hora "HH:MM" a partir de la cual pueden dispararse senales. Todo lo
           que necesites precalcular tiene que salir de barras ANTERIORES a esa
           hora: el harness solo le pasa esas a setup(). Esto hace el look-ahead
           imposible por construccion.

  setup(day, prep_bars, P) -> dict | None
           Contexto del dia. Devuelve None para saltarse el dia (filtro).
           Mete "meta" en el dict si quieres una etiqueta en el CSV de trades.

  signal(i, bars, ctx, P) -> intent | None
           Se evalua sobre la barra CERRADA bars[i]. bars son SOLO las barras
           hasta i incluida: no puedes ver el futuro aunque quieras.

Intent:
  {"dir": "long"|"short",
   "entry": "close" | <precio limite>,   # limite = espera a que el precio lo toque
   "stop": <precio>, "target": <precio>,
   "expire": <n barras para llenar el limite>,   # opcional
   "tag": "<etiqueta>"}                          # opcional

Reglas que el harness NO puede imponer y son tuyas:
  - Nombra el mecanismo antes de escribir el codigo (design.md §3).
  - Un parametro nuevo son 30 trades mas de muestra exigida (design.md §6).
"""

PARAMS = dict(lookback=20, rr=1.5, start="10:00")
DESC = "plantilla; copiar y renombrar"


def START(P):
    return P["start"]


def setup(day, prep, P):
    if len(prep) < P["lookback"]:
        return None
    ref = prep[-P["lookback"]:]
    return {"hi": max(b["h"] for b in ref), "lo": min(b["l"] for b in ref),
            "meta": "lb%d" % P["lookback"]}


def signal(i, bars, ctx, P):
    b = bars[i]
    if b["c"] > ctx["hi"]:
        risk = b["c"] - ctx["lo"]
        return {"dir": "long", "entry": "close", "stop": ctx["lo"],
                "target": b["c"] + P["rr"] * risk, "tag": "breakout"}
    return None
