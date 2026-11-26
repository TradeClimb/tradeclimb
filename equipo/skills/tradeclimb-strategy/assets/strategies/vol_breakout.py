"""
Ruptura por volatilidad: compresion previa y salida del rango comprimido.

Mecanismo: estructural. La volatilidad se agrupa; tras una compresion anormal
la expansion tiende a ser direccional. Arquetipo distinto de los otros dos:
no depende de una ventana horaria fija, sino de un ESTADO del mercado.
"""

PARAMS = dict(start="10:00", n=12, squeeze=0.6, rr=2.0, buffer=0.1, ref=60)
DESC = "compresion de rango seguida de expansion (breakout por volatilidad)"


def START(P):
    return P["start"]


def _rng(bars):
    return max(b["h"] for b in bars) - min(b["l"] for b in bars)


def _mean_window_range(bars, n):
    """Rango medio de una ventana de n barras. Comparar rango_12/12 con rango_60/60
    esta MAL: el rango crece ~sqrt(n), no ~n. Hay que medir ventanas iguales."""
    vals = [_rng(bars[k - n:k]) for k in range(n, len(bars) + 1)]
    return sum(vals) / len(vals) if vals else 0.0


def setup(day, prep, P):
    if len(prep) < P["ref"]:
        return None
    ref = _mean_window_range(prep[-P["ref"]:], P["n"])
    if ref <= 0:
        return None
    return {"ref": ref, "armed": False, "hi": None, "lo": None, "meta": ""}


def signal(i, bars, ctx, P):
    n = P["n"]
    if i < n:
        return None
    win = bars[i - n + 1:i + 1]
    hi, lo = max(b["h"] for b in win), min(b["l"] for b in win)
    width = hi - lo

    if not ctx["armed"]:
        if width < P["squeeze"] * ctx["ref"]:          # compresion detectada
            ctx.update(armed=True, hi=hi, lo=lo)
        return None

    b, band = bars[i], (ctx["hi"] - ctx["lo"])
    if band <= 0:
        ctx["armed"] = False
        return None
    pad = P["buffer"] * band
    if b["c"] > ctx["hi"] + pad:
        risk = b["c"] - ctx["lo"]
        ctx["armed"] = False
        return {"dir": "long", "entry": "close", "stop": ctx["lo"],
                "target": b["c"] + P["rr"] * risk, "tag": "squeeze_up"}
    if b["c"] < ctx["lo"] - pad:
        risk = ctx["hi"] - b["c"]
        ctx["armed"] = False
        return {"dir": "short", "entry": "close", "stop": ctx["hi"],
                "target": b["c"] - P["rr"] * risk, "tag": "squeeze_dn"}
    return None
