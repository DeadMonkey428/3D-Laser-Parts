"""DXF (nur LINE-Konturen, wie SolidCraft sie exportiert) -> SVG fuer den Laser.

Aufruf: python dxf2svg.py <dxf-ordner> <svg-ordner>
Jede Kontur wird zu einem geschlossenen Pfad, mm-genau, rote Haarlinie (Schneiden), ohne Fuellung.
Schraeg liegende Teile werden auf die kleinste Umrandung gedreht (1-Grad-Schritte).
"""
import glob
import math
import os
import sys


def read_lines(path):
    tok = [l.strip() for l in open(path, encoding="utf-8", errors="replace")]
    pairs = list(zip(tok[0::2], tok[1::2]))
    lines, cur, sec, e = [], None, None, {}
    for code, val in pairs + [("0", "EOF")]:
        if code == "2" and cur == "SECTION":
            sec = val
        if code == "0":
            if cur == "LINE" and sec == "ENTITIES":
                lines.append(((e["10"], e["20"]), (e["11"], e["21"])))
            if val == "ENDSEC":
                sec = None
            cur, e = val, {}
        elif cur == "LINE" and code in ("10", "20", "11", "21"):
            e[code] = float(val)
    return lines


def chain(lines):
    """Linien zu geschlossenen Konturen verketten."""
    key = lambda p: (round(p[0], 3), round(p[1], 3))
    adj = {}
    for i, (a, b) in enumerate(lines):
        adj.setdefault(key(a), []).append(i)
        adj.setdefault(key(b), []).append(i)
    used, loops = set(), []
    for start in range(len(lines)):
        if start in used:
            continue
        a, b = lines[start]
        used.add(start)
        loop, cur = [a, b], key(b)
        while cur != key(a):
            nxt = next((i for i in adj[cur] if i not in used), None)
            assert nxt is not None, "offene Kontur"
            used.add(nxt)
            p, q = lines[nxt]
            far = q if key(p) == cur else p
            loop.append(far)
            cur = key(far)
        loops.append(loop[:-1])
    return loops


def best_rotation(pts):
    def area(deg):
        c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        xs = [x * c - y * s for x, y in pts]
        ys = [x * s + y * c for x, y in pts]
        return (max(xs) - min(xs)) * (max(ys) - min(ys)), deg
    _, deg = min(area(d) for d in range(0, 180))
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    rot = lambda p: (p[0] * c - p[1] * s, p[0] * s + p[1] * c)
    # liegend (laengere Seite waagrecht)
    r = [rot(p) for p in pts]
    if max(y for _, y in r) - min(y for _, y in r) > max(x for x, _ in r) - min(x for x, _ in r):
        return lambda p: (-rot(p)[1], rot(p)[0])
    return rot


def to_svg(loops, margin=1.0):
    allpts = [p for l in loops for p in l]
    rot = best_rotation(allpts)
    loops = [[rot(p) for p in l] for l in loops]
    xs = [p[0] for l in loops for p in l]
    ys = [p[1] for l in loops for p in l]
    x0, y1 = min(xs) - margin, max(ys) + margin
    w, h = max(xs) - min(xs) + 2 * margin, max(ys) - min(ys) + 2 * margin
    paths = []
    for l in loops:  # y spiegeln: DXF y nach oben, SVG y nach unten
        d = "M " + " L ".join(f"{p[0] - x0:.3f},{y1 - p[1]:.3f}" for p in l) + " Z"
        paths.append(f'  <path d="{d}"/>')
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:.3f}mm" height="{h:.3f}mm" viewBox="0 0 {w:.3f} {h:.3f}">\n'
            f' <g fill="none" stroke="#ff0000" stroke-width="0.1">\n' + "\n".join(paths) + "\n </g>\n</svg>\n"), w, h


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(src, "*.dxf"))):
        lines = read_lines(f)
        loops = chain(lines)
        assert sum(len(l) for l in loops) == len(lines), f"{f}: nicht alle Linien verkettet"
        svg, w, h = to_svg(loops)
        name = os.path.splitext(os.path.basename(f))[0]
        open(os.path.join(dst, name + ".svg"), "w", encoding="utf-8").write(svg)
        print(f"{name:16} {len(loops)} Kontur(en)  {w - 2:6.1f} x {h - 2:6.1f} mm")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
