"""
Fade de un nivel de referencia del dia anterior (PDH / PDL).

Mecanismo: comportamental. Los extremos del dia previo concentran ordenes en
reposo; el primer toque suele producir reaccion. Arquetipo de NIVEL, no de
ventana ni de estado: el harness tiene que soportar tambien esto.

Nota: necesita el cierre del dia anterior, que setup() no ve (solo recibe las
barras del propio dia). Se resuelve con un cache entre dias — patron util para
cualquier estrategia que dependa de sesiones previas.
"""

PARAMS = dict(start="09:30", rr=1.5, pad=0.1, atr_n=14, stop_atr=0.8)
DESC = "fade del primer toque de PDH/PDL (nivel del dia anterior)"

_PREV = {"date": None, "hi": None, "lo": None, "cur_hi": None, "cur_lo": None}


def reset():
    """El harness la llama al inicio de cada corrida. Sin esto, un --sweep
    arrastra el estado del ultimo dia de la iteracion anterior: look-ahead real."""
    _PREV.update({k: None for k in _PREV})


def START(P):
    return P["start"]


def _atr(bars, n):
    trs = []
    for k in range(1, len(bars)):
        p, b = bars[k - 1], bars[k]
        trs.append(max(b["h"] - b["l"], abs(b["h"] - p["c"]), abs(b["l"] - p["c"])))
    return sum(trs[-n:]) / min(len(trs), n) if trs else None


def setup(day, prep, P):
    # Cierra el dia anterior y arranca el nuevo.
    if _PREV["date"] != day:
        _PREV["hi"], _PREV["lo"] = _PREV["cur_hi"], _PREV["cur_lo"]
        _PREV["date"] = day
        _PREV["cur_hi"] = max(b["h"] for b in prep)
        _PREV["cur_lo"] = min(b["l"] for b in prep)
    if _PREV["hi"] is None:
        return None                                   # primer dia: sin referencia
    atr = _atr(prep, P["atr_n"])
    if not atr or atr <= 0:
        return None
    return {"pdh": _PREV["hi"], "pdl": _PREV["lo"], "atr": atr,
            "hit_h": False, "hit_l": False,
            "meta": "pdh=%.1f pdl=%.1f" % (_PREV["hi"], _PREV["lo"])}


def signal(i, bars, ctx, P):
    b = bars[i]
    _PREV["cur_hi"] = max(_PREV["cur_hi"] or b["h"], b["h"])
    _PREV["cur_lo"] = min(_PREV["cur_lo"] or b["l"], b["l"])
    atr, pad = ctx["atr"], P["pad"] * ctx["atr"]

    if not ctx["hit_h"] and b["h"] >= ctx["pdh"] and b["c"] < ctx["pdh"]:
        ctx["hit_h"] = True
        risk = P["stop_atr"] * atr
        return {"dir": "short", "entry": "close", "stop": b["c"] + risk,
                "target": b["c"] - P["rr"] * risk, "tag": "pdh_fade"}
    if not ctx["hit_l"] and b["l"] <= ctx["pdl"] and b["c"] > ctx["pdl"]:
        ctx["hit_l"] = True
        risk = P["stop_atr"] * atr
        return {"dir": "long", "entry": "close", "stop": b["c"] - risk,
                "target": b["c"] + P["rr"] * risk, "tag": "pdl_fade"}
    return None
