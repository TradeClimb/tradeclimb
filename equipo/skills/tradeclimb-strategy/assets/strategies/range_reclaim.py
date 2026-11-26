"""
Rango horario -> sweep -> reclaim -> objetivo en una fraccion del rango.

Mecanismo: comportamental (barrido de stops sobre el extremo de un rango de
referencia, seguido de fallo de continuacion). Cubre por parametrizacion
Magic Hour, ORB, Initial Balance, IB25/75 y Lunchbox: son la misma estructura
con otra ventana y otro objetivo.
"""

PARAMS = dict(range="09:30-10:30", tfrac=0.5, rr=1.3, entry="close",
              mode="fade", pad=0.05, qlo=0.0, qhi=1.0)
DESC = "rango horario, sweep + reclaim, target fraccional (Magic Hour / ORB / IB)"


def _hhmm(s):
    h, m = s.split(":")
    return int(h) * 60 + int(m)


def START(P):
    return P["range"].split("-")[1]


def setup(day, prep, P):
    a, b = (_hhmm(x) for x in P["range"].split("-"))
    rng = [x for x in prep if a <= x["t"].hour * 60 + x["t"].minute < b]
    if len(rng) < 2:
        return None
    hi, lo = max(x["h"] for x in rng), min(x["l"] for x in rng)
    size = hi - lo
    if size <= 0:
        return None
    q = (rng[-1]["c"] - lo) / size                     # cuartil de cierre (test IB25/75)
    if not (P["qlo"] <= q <= P["qhi"]):
        return None
    return {"hi": hi, "lo": lo, "size": size, "swept": 0, "ext": None,
            "meta": "q=%.2f" % q}


def signal(i, bars, ctx, P):
    b = bars[i]
    hi, lo, size = ctx["hi"], ctx["lo"], ctx["size"]

    if ctx["swept"] == 0:
        if b["h"] > hi:
            ctx["swept"], ctx["ext"] = 1, b["h"]
        elif b["l"] < lo:
            ctx["swept"], ctx["ext"] = -1, b["l"]
        return None

    ctx["ext"] = max(ctx["ext"], b["h"]) if ctx["swept"] == 1 else min(ctx["ext"], b["l"])
    up = ctx["swept"] == 1
    if (b["c"] < hi) if up else (b["c"] > lo):         # reclaim
        short = up if P["mode"] == "fade" else not up
        lvl = hi if up else lo
        tgt = hi - P["tfrac"] * size if up else lo + P["tfrac"] * size
        entry = lvl if P["entry"] == "retest" else b["c"]
        if P["rr"] > 0:
            risk = abs(entry - tgt) / P["rr"]
            stop = entry + risk if short else entry - risk
        else:
            stop = ctx["ext"] + P["pad"] * size if short else ctx["ext"] - P["pad"] * size
        ctx["swept"] = 0
        return {"dir": "short" if short else "long",
                "entry": lvl if P["entry"] == "retest" else "close",
                "stop": stop, "target": tgt, "expire": 12, "tag": "reclaim"}
    return None
