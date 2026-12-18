"""Bausatz-Teile auf Sperrholzplatten anordnen -> eine SVG pro Platte.

Aufruf: python werkzeuge/nest.py <modellordner> [breite] [hoehe]   (Standard 400 x 300 mm)
- Teile aus <modell>/dxf_bausatz (+ Pruefkamm), optionale Teile aus <modell>/dxf_optional_* in die Restflaechen.
- Ergebnis: <modell>/svg_platten/Platte_N.svg
- Rot (#ff0000) = schneiden, Blau (#0000ff) = gravieren (Teilenamen als Linienschrift).
- Anordnung: Konturen als Pixelmasken (0.5 mm), 4 Drehungen, freie Plaetze per FFT-Korrelation, mehrere
  Reihenfolgen/Regeln, die beste gewinnt. Danach exakte Abstandspruefung auf den echten Konturen.
ponytail: nur 90-Grad-Drehungen, gierige Platzierung; Haltestege und Kerf-Ausgleich macht das Laserprogramm.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

from dxf2svg import best_rotation, chain, read_lines

MODEL = sys.argv[1] if len(sys.argv) > 1 else "."
SHEET_W, SHEET_H = (float(sys.argv[2]), float(sys.argv[3])) if len(sys.argv) > 3 else (400.0, 300.0)
MARGIN, GAP = 5.0, 2.0
OUT = "svg_platten"
RES = 0.5                      # mm pro Pixel
DIL = int(GAP / RES) + 1       # Abstand in Pixeln (+1 Sicherheit)
PAD = DIL + 1

# --- einfache Linienschrift (Raster 4 x 6, y nach oben) ---
FONT = {
    "0": [[(0, 0), (4, 0), (4, 6), (0, 6), (0, 0), (4, 6)]], "1": [[(1, 5), (2, 6), (2, 0)], [(1, 0), (3, 0)]],
    "2": [[(0, 6), (4, 6), (4, 3), (0, 3), (0, 0), (4, 0)]], "3": [[(0, 6), (4, 6), (4, 0), (0, 0)], [(1, 3), (4, 3)]],
    "4": [[(0, 6), (0, 3), (4, 3)], [(4, 6), (4, 0)]], "5": [[(4, 6), (0, 6), (0, 3), (4, 3), (4, 0), (0, 0)]],
    "6": [[(4, 6), (0, 6), (0, 0), (4, 0), (4, 3), (0, 3)]], "7": [[(0, 6), (4, 6), (2, 0)]],
    "8": [[(0, 0), (4, 0), (4, 6), (0, 6), (0, 0)], [(0, 3), (4, 3)]], "9": [[(0, 0), (4, 0), (4, 6), (0, 6), (0, 3), (4, 3)]],
    "A": [[(0, 0), (0, 4), (2, 6), (4, 4), (4, 0)], [(0, 3), (4, 3)]],
    "B": [[(0, 0), (0, 6), (3, 6), (4, 5), (4, 4), (3, 3), (0, 3)], [(3, 3), (4, 2), (4, 1), (3, 0), (0, 0)]],
    "F": [[(4, 6), (0, 6), (0, 0)], [(0, 3), (3, 3)]], "L": [[(0, 6), (0, 0), (4, 0)]],
    "M": [[(0, 0), (0, 6), (2, 3), (4, 6), (4, 0)]], "N": [[(0, 0), (0, 6), (4, 0), (4, 6)]],
    "O": [[(0, 0), (4, 0), (4, 6), (0, 6), (0, 0)]], "P": [[(0, 0), (0, 6), (4, 6), (4, 3), (0, 3)]],
    "R": [[(0, 0), (0, 6), (4, 6), (4, 3), (0, 3), (4, 0)]], "S": [[(4, 6), (0, 6), (0, 3), (4, 3), (4, 0), (0, 0)]],
    "W": [[(0, 6), (1, 0), (2, 3), (3, 0), (4, 6)]], "Y": [[(0, 6), (2, 3), (4, 6)], [(2, 3), (2, 0)]],
    "-": [[(1, 3), (3, 3)]], ".": [[(1.5, 0), (2.5, 0)]],
}


def text_paths(text, x, y, h):
    """Linienzuege fuer text, linke untere Ecke bei (x, y) in SVG-Koordinaten (y nach unten)."""
    s, out = h / 6, []
    for i, ch in enumerate(text):
        for stroke in FONT[ch]:
            out.append([(x + (gx + 6 * i) * s, y - gy * s) for gx, gy in stroke])
    return out


def inside(pt, loop):
    x, y, c = pt[0], pt[1], False
    for (x1, y1), (x2, y2) in zip(loop, loop[1:] + loop[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def label_spot(loop, text, w, h):
    """Platz fuer den Namen innerhalb der Kontur suchen (nicht in Schlitzen)."""
    n = len(text)
    for th in (3.0, 2.5, 2.0, 1.6):
        tw = (n * 6 - 2) * th / 6
        if tw > w - 2 or th > h - 2:
            continue
        cands = [(x, y) for x in frange(0.8, w - tw - 0.8, 1.0) for y in frange(th + 0.8, h - 0.8, 1.0)]
        cands.sort(key=lambda p: (p[0] + tw / 2 - w / 2) ** 2 + (p[1] - th / 2 - h / 2) ** 2)
        for x, y in cands:
            x0, y0, x1, y1 = x - 0.6, y - th - 0.6, x + tw + 0.6, y + 0.6
            probe = [(x0 + (x1 - x0) * i / 4, yy) for i in range(5) for yy in (y0, y1)] + [(x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2)]
            if all(inside(p, loop) for p in probe) and not any(x0 < px < x1 and y0 < py < y1 for px, py in loop):
                return x, y, th
    return None


def frange(a, b, step):
    out, v = [], a
    while v <= b:
        out.append(v)
        v += step
    return out


def load(folder, optional):
    parts = []
    for f in sorted(glob.glob(os.path.join(folder, "*.dxf"))):
        loops = chain(read_lines(f))
        rot = best_rotation([p for l in loops for p in l])
        loops = [[(rot(p)[0], -rot(p)[1]) for p in l] for l in loops]   # SVG: y nach unten
        xs = [p[0] for l in loops for p in l]
        ys = [p[1] for l in loops for p in l]
        loops = [[(x - min(xs), y - min(ys)) for x, y in l] for l in loops]
        name = os.path.splitext(os.path.basename(f))[0]
        parts.append(dict(name=name, loops=loops, w=max(xs) - min(xs), h=max(ys) - min(ys), optional=optional))
    return parts


def test_comb():
    """Pruefkamm: Schlitze 1.8 .. 2.2 mm, darunter die Breite graviert."""
    widths, pitch, depth, W, H = [1.8, 1.9, 2.0, 2.1, 2.2], 12.0, 7.0, 64.0, 15.0
    loop, labels = [(0, 0)], []
    for i, sw in enumerate(widths):
        cx = 8 + i * pitch
        loop += [(cx - sw / 2, 0), (cx - sw / 2, depth), (cx + sw / 2, depth), (cx + sw / 2, 0)]
        labels.append((f"{sw:.1f}", cx - 5.5 / 2 * 1.0, H - 1.5, 2.0))
    loop += [(W, 0), (W, H), (0, H)]
    return dict(name="PRUEFKAMM", loops=[loop], w=W, h=H, optional=False, labels=labels)


def rot(q, k, w, h):
    """Punkt um k*90 Grad drehen, Teil bleibt im positiven Quadranten."""
    x, y = q
    return [(x, y), (h - y, x), (w - x, h - y), (y, w - x)][k]


def dilate(m, r):
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def variants(p):
    """Pro Drehung: Masken F (Teil, 1 Pixel dicker) und C (Teil + Abstand)."""
    out = []
    for k in range(4):
        w, h = (p["w"], p["h"]) if k % 2 == 0 else (p["h"], p["w"])
        img = Image.new("1", (int(w / RES) + 2 * PAD + 2, int(h / RES) + 2 * PAD + 2), 0)
        d = ImageDraw.Draw(img)
        for l in p["loops"]:
            d.polygon([(rot(q, k, p["w"], p["h"])[0] / RES + PAD, rot(q, k, p["w"], p["h"])[1] / RES + PAD) for q in l], fill=1, outline=1)
        fill = np.array(img, dtype=bool)
        out.append(dict(k=k, F=dilate(fill, 1), C=dilate(fill, DIL)))
    return out


GW = int((SHEET_W - 2 * MARGIN) / RES) + 2 * (PAD - 1)   # Raster-Ursprung bei MARGIN - (PAD-1)*RES
GH = int((SHEET_H - 2 * MARGIN) / RES) + 2 * (PAD - 1)


def pack(parts, rule):
    sheets = []   # dict(occ, fft, items)
    for p in parts:
        for s in sheets + [None]:
            if s is None:
                s = dict(occ=np.zeros((GH, GW), bool), fft=None, items=[])
                sheets.append(s)
            if s["fft"] is None:
                s["fft"] = np.fft.rfft2(s["occ"].astype(np.float32))
            best = None
            for v in p["var"]:
                mh, mw = v["C"].shape
                if mh > GH or mw > GW:
                    continue
                corr = np.fft.irfft2(s["fft"] * v["cfft"], s=(GH, GW))[: GH - mh + 1, : GW - mw + 1]
                free = np.argwhere(corr < 0.5)
                if not len(free):
                    continue
                key = free[:, 1] * GH + free[:, 0] if rule == "links" else free[:, 0] * GW + free[:, 1]
                oy, ox = free[np.argmin(key)]
                sc = (ox, oy) if rule == "links" else (oy, ox)
                if best is None or sc < best[0]:
                    best = (sc, v, oy, ox)
            if best:
                _, v, oy, ox = best
                mh, mw = v["F"].shape
                s["occ"][oy:oy + mh, ox:ox + mw] |= v["F"]
                s["fft"] = None
                s["items"].append((p, v["k"], MARGIN + (ox + 1) * RES, MARGIN + (oy + 1) * RES))
                break
            if not s["items"]:
                raise SystemExit(f"{p['name']} ({p['w']:.0f} x {p['h']:.0f} mm) passt nicht auf die Platte")
    return sheets


def transform(p, k, x, y):
    return lambda q: (lambda r: (r[0] + x, r[1] + y))(rot(q, k, p["w"], p["h"]))


def seg_dist(P, A, B):
    """Minimaler Abstand Punkte P (n,2) zu Strecken A-B (m,2)."""
    AB = B - A
    t = np.clip(((P[:, None, :] - A[None]) * AB[None]).sum(-1) / np.maximum((AB * AB).sum(-1), 1e-12)[None], 0, 1)
    return np.sqrt(((A[None] + t[..., None] * AB[None] - P[:, None, :]) ** 2).sum(-1)).min()


def check(sheets):
    """Exakt: alles im Rand, kein Teil im anderen, Konturabstand >= GAP."""
    worst = GAP * 10
    for s in sheets:
        polys = []
        for p, k, x, y in s["items"]:
            tf = transform(p, k, x, y)
            pl = [np.array([tf(q) for q in l]) for l in p["loops"]]
            pts = np.vstack(pl)
            assert pts.min(0).min() >= MARGIN - 1e-6 and pts[:, 0].max() <= SHEET_W - MARGIN + 1e-6 \
                and pts[:, 1].max() <= SHEET_H - MARGIN + 1e-6, f"{p['name']} ragt in den Rand"
            polys.append((p["name"], pl, pts.min(0), pts.max(0)))
        for i, (na, la, lo_a, hi_a) in enumerate(polys):
            for nb, lb, lo_b, hi_b in polys[i + 1:]:
                if (lo_a > hi_b + GAP).any() or (lo_b > hi_a + GAP).any():
                    continue
                d = min(seg_dist(P, l, np.roll(l, -1, 0)) for P, L in ((np.vstack(la), lb), (np.vstack(lb), la)) for l in L)
                assert not inside(tuple(la[0][0]), [tuple(q) for q in lb[0]]) and not inside(tuple(lb[0][0]), [tuple(q) for q in la[0]]), f"{na} in {nb}"
                assert d >= GAP - 0.05, f"{na} / {nb}: nur {d:.2f} mm Abstand"
                worst = min(worst, d)
    return worst


def area(loop):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1]))) / 2


def labels_for(p, k):
    """Beschriftung waagrecht auf der Platte: erst in der gedrehten Lage suchen, sonst mitdrehen."""
    txt = p["name"].upper().replace("_", "-")
    if "labels" in p:
        return [(t, x, y, h, 0) for t, x, y, h in p["labels"]]
    w, h = (p["w"], p["h"]) if k % 2 == 0 else (p["h"], p["w"])
    spot = label_spot([rot(q, k, p["w"], p["h"]) for q in p["loops"][0]], txt, w, h)
    if spot:
        return [(txt, *spot, k)]          # schon gedrehte Koordinaten
    spot = label_spot(p["loops"][0], txt, p["w"], p["h"])
    return [(txt, *spot, 0)] if spot else []


def main():
    os.chdir(MODEL)
    main_parts = [test_comb()] + load("dxf_bausatz", False)
    opt = [p for d in sorted(glob.glob("dxf_optional_*")) for p in load(d, True)]
    for p in main_parts + opt:
        p["area"] = sum(area(l) for l in p["loops"])
        p["var"] = variants(p)
        for v in p["var"]:
            m = np.zeros((GH, GW), np.float32)
            if v["C"].shape[0] <= GH and v["C"].shape[1] <= GW:
                m[: v["C"].shape[0], : v["C"].shape[1]] = v["C"]
            v["cfft"] = np.conj(np.fft.rfft2(m))
    orders = {"bbox": lambda p: -p["w"] * p["h"], "flaeche": lambda p: -p["area"],
              "laenge": lambda p: -max(p["w"], p["h"])}
    best = None
    for oname, key in orders.items():
        for rule in ("links", "unten"):
            sheets = pack(sorted(main_parts, key=key) + sorted(opt, key=key), rule)
            last = sheets[-1]["occ"]
            ext = np.argwhere(last.any(0)).max() if rule == "links" else np.argwhere(last.any(1)).max()
            score = (len(sheets), ext / (GW if rule == "links" else GH))
            print(f"  {oname:8} {rule:6}: {len(sheets)} Platten, letzte zu {100 * score[1]:.0f} % belegt")
            if best is None or score < best[0]:
                best = (score, sheets, oname, rule)
    _, sheets, oname, rule = best
    worst = check(sheets)

    os.makedirs(OUT, exist_ok=True)
    for old in glob.glob(os.path.join(OUT, "Platte_*.svg")):
        os.remove(old)
    unlabeled = []
    for i, s in enumerate(sheets, 1):
        cut, eng, used = [], [], 0.0
        for p, k, x, y in s["items"]:
            tf = transform(p, k, x, y)
            for l in p["loops"]:
                cut.append("M " + " L ".join(f"{a:.3f},{b:.3f}" for a, b in map(tf, l)) + " Z")
            used += p["area"]
            labels = labels_for(p, k)
            unlabeled += [] if labels else [p["name"]]
            for txt, lx, ly, th, done in labels:
                for stroke in text_paths(txt, lx, ly, th):
                    pts = [(a + x, b + y) for a, b in stroke] if done == k and k else list(map(tf, stroke))
                    eng.append("M " + " L ".join(f"{a:.3f},{b:.3f}" for a, b in pts))
        svg = (f'<?xml version="1.0" encoding="UTF-8"?>\n'
               f'<svg xmlns="http://www.w3.org/2000/svg" width="{SHEET_W:g}mm" height="{SHEET_H:g}mm" viewBox="0 0 {SHEET_W:g} {SHEET_H:g}">\n'
               f' <g id="gravieren" fill="none" stroke="#0000ff" stroke-width="0.1">\n' + "\n".join(f'  <path d="{d}"/>' for d in eng) + "\n </g>\n"
               f' <g id="schneiden" fill="none" stroke="#ff0000" stroke-width="0.1">\n' + "\n".join(f'  <path d="{d}"/>' for d in cut) + "\n </g>\n"
               f'</svg>\n')
        open(os.path.join(OUT, f"Platte_{i}.svg"), "w", encoding="utf-8").write(svg)
        opt_n = sum(p["optional"] for p, *_ in s["items"])
        print(f"Platte {i}: {len(s['items']):2} Teile ({opt_n} optional), {100 * used / (SHEET_W * SHEET_H):4.1f} % Holz genutzt")
    print(f"{len(sheets)} Platten {SHEET_W:g} x {SHEET_H:g} mm (Reihenfolge {oname}, Regel {rule}), "
          f"kleinster Konturabstand {worst:.2f} mm; ohne Beschriftung: {unlabeled}")


if __name__ == "__main__":
    main()
