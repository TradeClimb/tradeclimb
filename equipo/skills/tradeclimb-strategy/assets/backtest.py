#!/usr/bin/env python3
"""
Harness de backtest agnostico a la estrategia.

El motor NO sabe nada de ningun setup. Aporta lo que toda estrategia necesita
igual: sesiones, ejecucion de ordenes, gestion barra a barra, costes, ambiguedad
intrabarra, metricas en R, disciplina in-sample/out-of-sample, barrido de
parametros y corte por año.

La logica de cada estrategia vive en assets/strategies/<nombre>.py.
Una estrategia nueva son ~25 lineas. Ver strategies/_template.py.

  python backtest.py --list
  python backtest.py datos.csv --strategy range_reclaim --set tfrac=0.5
"""

import argparse, csv, importlib.util, math, os, sys, statistics as st
from collections import defaultdict
from datetime import datetime, timedelta

Z95 = 1.959963985
SDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "strategies")


# ------------------------------------------------------------------ utilidades

def hhmm(s):
    h, m = str(s).split(":")
    return int(h) * 60 + int(m)


def mins(dt):
    return dt.hour * 60 + dt.minute


def parse_ts(s):
    s = s.strip()
    if s.isdigit():
        v = int(s)
        if v > 1e11:
            v //= 1000
        return datetime.utcfromtimestamp(v)
    for f in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M",
              "%Y-%m-%d %H:%M", "%d/%m/%Y %H:%M", "%m/%d/%Y %H:%M"):
        try:
            return datetime.strptime(s.replace("Z", "").split("+")[0], f)
        except ValueError:
            pass
    raise SystemExit("No se reconoce el formato de fecha: %r" % s)


def load(path, tz_shift):
    rows = []
    with open(path, newline="", encoding="utf-8-sig") as fh:
        rd = csv.DictReader(fh)
        cols = {c.lower().strip(): c for c in rd.fieldnames or []}
        need = {}
        for want, alts in (("t", ("time", "date", "datetime", "timestamp")),
                           ("o", ("open",)), ("h", ("high",)),
                           ("l", ("low",)), ("c", ("close",))):
            for alt in alts:
                if alt in cols:
                    need[want] = cols[alt]
                    break
            else:
                raise SystemExit("Falta la columna %s (cabeceras: %s)" % (want, rd.fieldnames))
        vcol = cols.get("volume")
        bad = 0
        for r in rd:
            try:
                rows.append({"t": parse_ts(r[need["t"]]) + timedelta(hours=tz_shift),
                             "o": float(r[need["o"]]), "h": float(r[need["h"]]),
                             "l": float(r[need["l"]]), "c": float(r[need["c"]]),
                             "v": float(r[vcol]) if vcol and r.get(vcol) else 0.0})
            except (ValueError, KeyError):
                bad += 1
                continue
    if bad:
        print("  AVISO: %d filas del CSV descartadas por ilegibles." % bad)
    rows.sort(key=lambda b: b["t"])
    dedup, seen = [], set()
    for b in rows:                     # timestamps duplicados = senales espurias
        if b["t"] not in seen:
            seen.add(b["t"])
            dedup.append(b)
    if len(dedup) != len(rows):
        print("  AVISO: %d barras con timestamp duplicado descartadas." % (len(rows) - len(dedup)))
    rows = dedup
    if not rows:
        raise SystemExit("CSV sin barras utilizables.")
    return rows


def load_strategy(name):
    path = os.path.join(SDIR, name + ".py")
    if not os.path.exists(path):
        raise SystemExit("No existe la estrategia %r en %s" % (name, SDIR))
    spec = importlib.util.spec_from_file_location("strat_" + name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    for attr in ("PARAMS", "START", "setup", "signal"):
        if not hasattr(mod, attr):
            raise SystemExit("La estrategia %r no define %s" % (name, attr))
    return mod


def coerce(default, raw):
    if isinstance(default, bool):
        return str(raw).lower() in ("1", "true", "si", "yes")
    if isinstance(default, int) and not isinstance(default, bool):
        return int(raw)
    if isinstance(default, float):
        return float(raw)
    return raw


# ------------------------------------------------------------------ motor

def run(bars, mod, P, cfg):
    """Devuelve (trades, ambiguos, diagnostico).

    Garantia dura contra el look-ahead: setup() solo recibe las barras ANTERIORES
    a la hora de arranque, y signal() solo recibe bars[:i+1]. No depende de que
    quien escriba la estrategia se porte bien.
    """
    days = defaultdict(list)
    for b in bars:
        days[b["t"].date()].append(b)

    cutoff = cfg["cutoff"]
    if hasattr(mod, "reset"):
        mod.reset()          # los modulos con estado entre dias deben limpiarlo aqui
    trades, amb = [], 0
    diag = {"dias": 0, "sin_prep": 0, "descartados": 0, "intents_invalidos": 0}
    start_m = hhmm(mod.START(P))

    for day in sorted(days):
        db = days[day]
        diag["dias"] += 1

        start_idx = next((k for k, b in enumerate(db) if mins(b["t"]) >= start_m), None)
        if start_idx is None or start_idx < 2:
            diag["sin_prep"] += 1
            continue

        ctx = mod.setup(day, db[:start_idx], P)
        if ctx is None:
            diag["descartados"] += 1
            continue

        i, taken = start_idx, 0
        while i < len(db) and taken < cfg["max_trades"]:
            if mins(db[i]["t"]) >= cutoff:
                break
            intent = mod.signal(i, db[:i + 1], ctx, P)
            if not intent:
                i += 1
                continue

            short = intent["dir"] == "short"
            stop, tgt = float(intent["stop"]), float(intent["target"])

            # ---- ejecucion de la entrada
            if intent.get("entry") in (None, "close"):
                entry, j = db[i]["c"], i + 1
            else:
                lvl = float(intent["entry"])
                j, exp = None, i + int(intent.get("expire", 10 ** 6))
                for k in range(i + 1, min(len(db), exp + 1)):
                    if mins(db[k]["t"]) >= cutoff:
                        break
                    if (db[k]["h"] >= lvl) if short else (db[k]["l"] <= lvl):
                        j = k + 1
                        break
                    if (db[k]["l"] <= tgt) if short else (db[k]["h"] >= tgt):
                        break          # alcanza el objetivo antes de llenar: no hay trade
                if j is None:
                    i += 1
                    continue
                entry = lvl

            risk, reward = abs(entry - stop), abs(entry - tgt)
            # Stop y target TIENEN que quedar en lados opuestos del entry. Si no,
            # el trade se "gana" sin que el precio se mueva. Con tfrac=0 pasaba.
            bad_side = (stop <= entry or tgt >= entry) if short else (stop >= entry or tgt <= entry)
            if risk <= 0 or reward <= 0 or bad_side:
                diag["intents_invalidos"] += 1
                i += 1
                continue

            # ---- gestion barra a barra
            out, res, last_close = None, 0.0, entry
            for k in range(j, len(db)):
                if mins(db[k]["t"]) >= cutoff:
                    break
                x = db[k]
                last_close = x["c"]
                hs = (x["h"] >= stop) if short else (x["l"] <= stop)
                ht = (x["l"] <= tgt) if short else (x["h"] >= tgt)
                if hs and ht:
                    amb += 1
                    out, res = "amb", (-1.0 if cfg["intrabar"] == "pessimistic" else reward / risk)
                    break
                if hs:
                    out, res = "stop", -1.0
                    break
                if ht:
                    out, res = "target", reward / risk
                    break
            if out is None:
                res = ((entry - last_close) if short else (last_close - entry)) / risk
                out = "cutoff"

            trades.append({"date": day, "time": db[min(j, len(db) - 1)]["t"],
                           "dir": "S" if short else "L", "R": res - cfg["cost_r"],
                           "out": out, "tag": intent.get("tag", ""),
                           "entry": entry, "meta": ctx.get("meta", "")})
            taken += 1
            i = max(j, i + 1)

    return trades, amb, diag


# ------------------------------------------------------------------ metricas

def streak(rs):
    worst = cur = 0
    for r in rs:
        cur = cur + 1 if r <= 0 else 0
        worst = max(worst, cur)
    return worst


def maxdd(rs):
    peak = eq = dd = 0.0
    for r in rs:
        eq += r
        peak = max(peak, eq)
        dd = min(dd, eq - peak)
    return dd


def report(trades, cfg, label=""):
    n = len(trades)
    if n == 0:
        print("  %-16s sin trades" % label)
        return None
    rs = [t["R"] for t in trades]
    wins = [r for r in rs if r > 0]
    wr = len(wins) / n
    avg_rr = st.mean(wins) if wins else 1.0
    be_net = (1 + cfg["cost_r"]) / (1 + avg_rr)
    if n < 10:
        print("  %-16s n=%-4d muestra irrisoria: no se calculan metricas. "
              "Revisa los filtros de la estrategia — probablemente no dispara." % (label, n))
        return None
    se = math.sqrt(wr * (1 - wr) / n)
    lo, hi = max(0.0, wr - Z95 * se), min(1.0, wr + Z95 * se)
    need = (Z95 ** 2 * wr * (1 - wr) / (wr - be_net) ** 2) if wr > be_net else float("inf")
    months = len({(t["date"].year, t["date"].month) for t in trades}) or 1
    print("  %-16s n=%-4d WR=%5.1f%% [%.1f-%.1f] E=%+.3fR sd=%.2f RRmed=%.2f "
          "BE=%.1f%% margen=%+.1fpp N_nec=%s racha=%d maxDD=%.1fR %.1f tr/mes"
          % (label, n, wr * 100, lo * 100, hi * 100, st.mean(rs),
             st.pstdev(rs) if n > 1 else 0, avg_rr, be_net * 100, (wr - be_net) * 100,
             ("%d" % math.ceil(need)) if need != float("inf") else "n/a",
             streak(rs), maxdd(rs), n / months))
    if wr <= be_net:
        print("                   -> WR bajo el break-even neto. Sin edge.")
    elif lo <= be_net:
        print("                   -> el IC95% cruza el break-even: insufficient data.")

    # La salida por hora de corte es asimetrica: para a los perdedores en -1R y
    # deja correr a los ganadores hasta la campana. Si de ahi sale el beneficio,
    # la estrategia no tiene regla de salida: la tiene el harness por defecto.
    cut = [t["R"] for t in trades if t["out"] == "cutoff"]
    tot = sum(rs)
    if cut and tot > 0 and sum(cut) / tot > 0.25:
        print("                   -> AVISO: el %.0f%% del resultado sale de %d cierres por hora"
              " de corte. Define la salida (campo 12 de la ficha) o el resultado es del motor,"
              " no de la estrategia." % (100 * sum(cut) / tot, len(cut)))
    return {"n": n, "wr": wr, "exp": st.mean(rs), "be": be_net}


# ------------------------------------------------------------------ cli

def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    p = argparse.ArgumentParser()
    p.add_argument("csv", nargs="?")
    p.add_argument("--strategy", default="range_reclaim")
    p.add_argument("--list", action="store_true")
    p.add_argument("--set", action="append", default=[], metavar="K=V")
    p.add_argument("--cutoff", default="16:00")
    p.add_argument("--cost-r", type=float, default=0.10, dest="cost_r")
    p.add_argument("--max-trades", type=int, default=1, dest="max_trades")
    p.add_argument("--intrabar", choices=["pessimistic", "optimistic"], default="pessimistic")
    p.add_argument("--tz-shift", type=float, default=0.0, dest="tz_shift")
    p.add_argument("--split", default="")
    p.add_argument("--sweep", default="", metavar="PARAM=v1,v2,v3")
    p.add_argument("--trades-csv", default="")
    a = p.parse_args()

    if a.list:
        print("Estrategias en %s:\n" % SDIR)
        for f in sorted(os.listdir(SDIR)):
            if f.endswith(".py") and not f.startswith("__"):
                m = load_strategy(f[:-3])
                print("  %-16s %s" % (f[:-3], getattr(m, "DESC", "")))
                print("  %-16s %s\n" % ("", ", ".join("%s=%s" % kv for kv in m.PARAMS.items())))
        return
    if not a.csv:
        raise SystemExit("Falta el CSV. Usa --list para ver las estrategias.")

    mod = load_strategy(a.strategy)
    P = dict(mod.PARAMS)
    for kv in a.set:
        k, _, v = kv.partition("=")
        if k not in P:
            raise SystemExit("%r no es parametro de %s. Validos: %s" % (k, a.strategy, ", ".join(P)))
        P[k] = coerce(P[k], v)

    if a.cost_r < 0:
        raise SystemExit("--cost-r negativo convierte perdidas en ganancias. No.")
    cfg = {"cutoff": hhmm(a.cutoff), "cost_r": a.cost_r,
           "max_trades": a.max_trades, "intrabar": a.intrabar}

    bars = load(a.csv, a.tz_shift)
    print("Barras: %d  |  %s -> %s" % (len(bars), bars[0]["t"], bars[-1]["t"]))
    print("Estrategia: %s  |  %s" % (a.strategy, ", ".join("%s=%s" % kv for kv in P.items())))
    print("Coste %.2fR  intrabarra %s  cutoff %s  max %d/dia\n"
          % (a.cost_r, a.intrabar, a.cutoff, a.max_trades))

    trades, amb, diag = run(bars, mod, P, cfg)
    if diag["sin_prep"]:
        print("  AVISO: %d de %d dias sin barras antes del arranque (%s). Revisa la ventana,"
              " --tz-shift o la cobertura del CSV." % (diag["sin_prep"], diag["dias"], mod.START(P)))
    if diag["descartados"]:
        print("  %d dias descartados por el filtro de la estrategia." % diag["descartados"])
    if diag["intents_invalidos"]:
        print("  AVISO: %d senales descartadas por stop/target en el lado equivocado del entry."
              " Revisa los parametros: la estrategia esta generando trades imposibles."
              % diag["intents_invalidos"])
    report(trades, cfg, "TOTAL")
    if amb:
        print("  ambiguas (stop y target en la misma barra): %d de %d (%.0f%%)"
              % (amb, len(trades), 100 * amb / max(len(trades), 1)))

    if a.split:
        cut = datetime.strptime(a.split, "%Y-%m-%d").date()
        print()
        report([t for t in trades if t["date"] < cut], cfg, "IN-SAMPLE")
        report([t for t in trades if t["date"] >= cut], cfg, "OUT-OF-SAMPLE")

    by_year = defaultdict(list)
    for t in trades:
        by_year[t["date"].year].append(t)
    if len(by_year) > 1:
        print()
        for y in sorted(by_year):
            report(by_year[y], cfg, str(y))

    if a.sweep:
        k, _, vals = a.sweep.partition("=")
        if k not in P:
            raise SystemExit("%r no es parametro de %s" % (k, a.strategy))
        print("\nTest de meseta sobre %s (design.md §6): un pico aislado es ruido." % k)
        for v in vals.split(","):
            tr, _, _ = run(bars, mod, dict(P, **{k: coerce(P[k], v)}), cfg)
            report(tr, cfg, "%s=%s" % (k, v))

    if a.trades_csv:
        with open(a.trades_csv, "w", newline="", encoding="utf-8") as fh:
            w = csv.writer(fh)
            w.writerow(["fecha", "hora", "dir", "R", "salida", "tag", "entrada", "meta"])
            for t in trades:
                w.writerow([t["date"], t["time"].strftime("%H:%M"), t["dir"], "%.3f" % t["R"],
                            t["out"], t["tag"], "%.2f" % t["entry"], t["meta"]])
        print("\nTrades -> %s" % a.trades_csv)


if __name__ == "__main__":
    main()
