"""
Continuacion de tendencia: retroceso a VWAP de sesion en la direccion del sesgo.

Mecanismo: estructural. VWAP es la referencia de ejecucion institucional intradia;
en sesiones direccionales actua como zona de recarga. Arquetipo OPUESTO al de
range_reclaim (continuacion, no reversion) — sirve para comprobar que el harness
no esta sesgado hacia una familia.
"""

PARAMS = dict(start="11:00", bias_min=0.3, band=0.15, rr=2.0, atr_n=14, stop_atr=1.0)
DESC = "pullback a VWAP de sesion a favor del sesgo del dia (continuacion)"


def START(P):
    return P["start"]


def _vwap(bars):
    num = den = 0.0
    for b in bars:
        tp = (b["h"] + b["l"] + b["c"]) / 3.0
        w = b["v"] if b["v"] > 0 else 1.0
        num += tp * w
        den += w
    return num / den if den else None


def _atr(bars, n):
    trs = []
    for k in range(1, len(bars)):
        p, b = bars[k - 1], bars[k]
        trs.append(max(b["h"] - b["l"], abs(b["h"] - p["c"]), abs(b["l"] - p["c"])))
    return sum(trs[-n:]) / min(len(trs), n) if trs else None


def setup(day, prep, P):
    atr = _atr(prep, P["atr_n"])
    v = _vwap(prep)
    if not atr or not v or atr <= 0:
        return None
    # Sesgo: cuanto se ha alejado el cierre del VWAP, medido en ATR.
    bias = (prep[-1]["c"] - v) / atr
    if abs(bias) < P["bias_min"]:
        return None                                  # sesion sin direccion: fuera
    return {"atr": atr, "dir": 1 if bias > 0 else -1, "bars": list(prep),
            "meta": "bias=%.2f" % bias}


def signal(i, bars, ctx, P):
    ctx["bars"] = bars                               # VWAP acumulado de la sesion
    v = _vwap(bars)
    if v is None:
        return None
    b, atr, d = bars[i], ctx["atr"], ctx["dir"]
    near = abs(b["l"] - v) <= P["band"] * atr if d > 0 else abs(b["h"] - v) <= P["band"] * atr
    beyond = b["c"] > v if d > 0 else b["c"] < v      # cierra del lado correcto
    if near and beyond:
        risk = P["stop_atr"] * atr
        stop = b["c"] - risk if d > 0 else b["c"] + risk
        tgt = b["c"] + P["rr"] * risk if d > 0 else b["c"] - P["rr"] * risk
        return {"dir": "long" if d > 0 else "short", "entry": "close",
                "stop": stop, "target": tgt, "tag": "vwap_pb"}
    return None
