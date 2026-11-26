"""
Fade del hueco de apertura: si la sesion abre lejos del cierre anterior,
operar a favor del cierre del hueco.

Mecanismo: comportamental. Los huecos intradia sin noticia detras tienden a
rellenarse porque no hay flujo nuevo que los sostenga.
"""

PARAMS = dict(start="09:45", min_gap=0.5, rr=1.0, stop_mult=1.5, atr_n=14)
DESC = "fade del hueco de apertura hacia el cierre del dia anterior"

_PREV = {"date": None, "close": None, "last": None}


def reset():
    """El harness la llama al inicio de cada corrida. Sin esto, un --sweep
    arrastra el estado del ultimo dia de la iteracion anterior: look-ahead real."""
    _PREV.update({k: None for k in _PREV})


def START(P):
    return P["start"]


def _atr(bars, n):
    trs = [max(b["h"] - b["l"], abs(b["h"] - p["c"]), abs(b["l"] - p["c"]))
           for p, b in zip(bars, bars[1:])]
    return sum(trs[-n:]) / min(len(trs), n) if trs else None


def setup(day, prep, P):
    if _PREV["date"] != day:                       # arranca sesion nueva
        _PREV["close"] = _PREV["last"]
        _PREV["date"] = day
    _PREV["last"] = prep[-1]["c"]
    if _PREV["close"] is None:
        return None
    atr = _atr(prep, P["atr_n"])
    if not atr or atr <= 0:
        return None
    gap = (prep[0]["o"] - _PREV["close"]) / atr     # hueco medido en ATR
    if abs(gap) < P["min_gap"]:
        return None                                # sin hueco: no hay dia
    return {"prev_close": _PREV["close"], "atr": atr, "gap": gap,
            "done": False, "meta": "gap=%.2f" % gap}


def signal(i, bars, ctx, P):
    _PREV["last"] = bars[i]["c"]
    if ctx["done"]:
        return None
    ctx["done"] = True
    b, atr = bars[i], ctx["atr"]
    up = ctx["gap"] > 0                            # hueco al alza -> se vende
    risk = P["stop_mult"] * atr
    tgt = ctx["prev_close"]                        # objetivo: cerrar el hueco
    if abs(b["c"] - tgt) < 0.2 * atr:
        return None                                # ya casi cerrado, no hay recorrido
    return {"dir": "short" if up else "long", "entry": "close",
            "stop": b["c"] + risk if up else b["c"] - risk,
            "target": tgt, "tag": "gap_fade"}
