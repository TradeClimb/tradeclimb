#!/usr/bin/env python3
"""
Test de aportacion marginal: decide si una estrategia candidata merece un hueco
en el playbook, o si es la exposicion que ya tienes con otro nombre.

Entrada: los CSV que genera backtest.py --trades-csv.
El PRIMERO es la candidata; el resto, el playbook actual.

  python combine.py candidata.csv existente1.csv existente2.csv
"""

import csv, sys, math, statistics as st
from collections import defaultdict
from datetime import datetime


def load(path):
    rows = []
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            try:
                rows.append({"d": datetime.strptime(r["fecha"], "%Y-%m-%d").date(),
                             "h": int(r["hora"].split(":")[0]),
                             "R": float(r["R"])})
            except (ValueError, KeyError):
                continue
    if not rows:
        raise SystemExit("%s no tiene trades legibles (esperaba columnas fecha,hora,R)" % path)
    return rows


def daily(rows, days):
    per = defaultdict(float)
    for r in rows:
        per[r["d"]] += r["R"]
    return [per.get(d, 0.0) for d in days]


def corr(a, b):
    n = len(a)
    if n < 3:
        return 0.0
    ma, mb = st.mean(a), st.mean(b)
    va = math.sqrt(sum((x - ma) ** 2 for x in a))
    vb = math.sqrt(sum((x - mb) ** 2 for x in b))
    if va == 0 or vb == 0:
        return 0.0
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (va * vb)


def maxdd(series):
    peak = eq = dd = 0.0
    for r in series:
        eq += r
        peak = max(peak, eq)
        dd = min(dd, eq - peak)
    return dd


def hours(rows):
    h = defaultdict(int)
    for r in rows:
        h[r["h"]] += 1
    tot = sum(h.values())
    return {k: v / tot for k, v in h.items()}


def overlap(h1, h2):
    return sum(min(h1.get(k, 0), h2.get(k, 0)) for k in set(h1) | set(h2))


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)

    paths = sys.argv[1:]
    sets = [load(p) for p in paths]
    days = sorted({r["d"] for s in sets for r in s})
    series = [daily(s, days) for s in sets]
    cand, rest = series[0], series[1:]
    hs = [hours(s) for s in sets]

    print("Dias cubiertos: %d  |  candidata: %s (%d trades)"
          % (len(days), paths[0], len(sets[0])))
    print()

    print("CORRELACION Y SOLAPAMIENTO frente a cada estrategia del playbook")
    worst_c, worst_o = 0.0, 0.0
    for k in range(1, len(sets)):
        c = corr(cand, series[k])
        o = overlap(hs[0], hs[k])
        worst_c, worst_o = max(worst_c, abs(c)), max(worst_o, o)
        flag = "MISMA EXPOSICION" if abs(c) > 0.6 else ("solapa" if o > 0.5 else "ok")
        print("  %-28s corr_diaria=%+.2f  solape_horario=%.0f%%   %s"
              % (paths[k], c, o * 100, flag))
    if len(sets) == 1:
        print("  (sin playbook con el que comparar: la candidata entra por defecto)")
    print()

    base = [sum(x) for x in zip(*rest)] if rest else [0.0] * len(days)
    comb = [b + c for b, c in zip(base, cand)]

    def line(name, s, n):
        print("  %-14s expectancy=%+.3fR/dia  total=%+.1fR  maxDD=%.1fR  sd=%.2f"
              % (name, st.mean(s), sum(s), maxdd(s), st.pstdev(s) if len(s) > 1 else 0))

    print("CARTERA")
    if rest:
        line("sin candidata", base, 0)
    line("candidata sola", cand, 0)
    line("con candidata", comb, 0)

    d_exp = st.mean(comb) - (st.mean(base) if rest else 0.0)
    d_dd = maxdd(comb) - (maxdd(base) if rest else 0.0)
    print("\n  delta expectancy = %+.3fR/dia   delta maxDD = %+.1fR (positivo = mejora)"
          % (d_exp, d_dd))

    print("\nVEREDICTO")
    reasons = []
    if worst_c > 0.6:
        reasons.append("correlacion diaria %.2f > 0.60: es la misma exposicion" % worst_c)
    if worst_o > 0.5 and d_dd < 0:
        reasons.append("solapa %.0f%% en franja horaria y empeora el drawdown" % (worst_o * 100))
    if d_exp <= 0 and d_dd < 0:
        reasons.append("no aporta expectancy y empeora el drawdown")
    if reasons:
        print("  NO ENTRA. Motivos:")
        for r in reasons:
            print("   - " + r)
    else:
        print("  Candidata a entrar: aporta algo que el playbook no tiene.")
        print("  Falta: capacidad de atencion (canon: 2-3 unidades) y el visto bueno")
        print("  de sizing y limites, que son de tradeclimb-risk, no de aqui.")


if __name__ == "__main__":
    main()
