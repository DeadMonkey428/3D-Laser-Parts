// Raumschiff im Stil eines klassischen Sternenkreuzers (eigene, vereinfachte Form) als Steck-Raster fuer den Laser.
// SolidCraft run_script. Masse in mm. x = Laengsachse (Bug bei 0), y = quer, z = hoch.
// Drei Raster: Untertasse (S), Rumpf mit Hals (H), zwei Gondeln (NL/NR). Die Rippen R0, Rp/Rm8, Rp/Rm16 laufen von der
// Untertasse durch den Hals in den Rumpf. Die Spanten XP tragen je zwei Streben, die mit dem Gondelspant am selben x
// zu einem Teil verbunden sind.
// Schlitzrichtung pro Spant: von unten, wenn keine Rippe ueber dem Spant weitergeht, sonst von oben
// (Strebenspanten und Gondelspanten: immer von oben).

const T = 2.0, SLOT = 2.0, PITCH = 8, STEP = 1, CLR = 0.5, MINH = 1.5 * T + 0.1;
const OUT = "";   // DXF-Ziel ("" = kein Export). Bau + Export zusammen koennen das 120-s-Limit von run_script sprengen:
                  // dann erst bauen und den Export-Teil (parts + file.export_face_dxf) als eigenes Skript ohne Neubau starten.
const h = SLOT / 2;
const sq = (v: number) => v * v;
const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
{ const tl = cmd("document.inspect", { timeline: "summary", bodies: false, measure: false }).timeline;   // alten Stand loeschen
  if (tl.length) cmd("timeline.delete", { features: tl.map((f: any) => f.id) }); }

// ---------- Form ----------
const SX = 80, SA = 80, SB = 104, ZS = 45;             // Untertasse: Mitte x, Halbachsen x/y, Mittelebene z
const sRR = (x: number, y: number) => Math.sqrt(sq((x - SX) / SA) + sq(y / SB));
const sIn = (x: number, y: number) => sRR(x, y) < 1;
const dome = (x: number, y: number, cx: number, r: number, hgt: number) => { const d = Math.hypot(x - cx, y); return d < r ? hgt * Math.sqrt(1 - sq(d / r)) : 0; };
const sTop = (x: number, y: number) => ZS + 3.5 + 8 * (1 - sq(sRR(x, y))) + dome(x, y, SX + 5, 12, 4);
const sBot = (x: number, y: number) => ZS - 3.5 - 4 * (1 - sq(sRR(x, y))) - dome(x, y, SX, 10, 2);
const xse = (y: number) => SX + SA * Math.sqrt(Math.max(0, 1 - sq(y / SB)));   // Hinterkante der Untertasse
const HX0 = 125, HXN = 170, HX1 = 310;                 // Rumpf: Bug, Ende der Bugrundung, Heck
const nose = (x: number) => x < HX0 || x > HX1 ? 0 : x < HXN ? Math.sqrt(Math.max(0, 1 - sq((HXN - x) / (HXN - HX0)))) : 1;
const hw = (x: number) => nose(x) * (20 - 8 * smooth((x - 240) / 70));
const htop = (x: number) => nose(x) * (8 - 3 * smooth((x - 240) / 70));
const hbot = (x: number) => nose(x) * (-19 + 11 * smooth((x - 210) / 100));
const hS = (x: number, y: number) => { const w = hw(x); return w > Math.abs(y) ? Math.sqrt(1 - sq(y / w)) : 0; };
const hTop = (x: number, y: number) => htop(x) * hS(x, y);
const hBot = (x: number, y: number) => hbot(x) * hS(x, y);
const hIn = (x: number, y: number) => (hTop(x, y) - hBot(x, y)) / 2 >= MINH;
const NW = 19;                                         // Hals fuer |y| <= NW (Rippen 0, +-8, +-16)
const NA = [112, sBot(112, 0)], ND = [160, hTop(160, 0)], NC = [250, hTop(250, 0)];
const lin = (P: number[], Q: number[], x: number) => P[1] + (Q[1] - P[1]) * (x - P[0]) / (Q[0] - P[0]);
const neck = (x: number, y: number) => {
  if (Math.abs(y) > NW || x < NA[0] || x > NC[0]) return null;
  const top = sIn(x, y) ? sBot(x, y) + 1 : lin([xse(y), ZS - 3.5], NC, x);
  let bot: number;
  if (x <= ND[0]) bot = hIn(x, y) ? Math.min(lin(NA, ND, x), hTop(x, y) - 1) : lin(NA, ND, x);
  else if (hIn(x, y)) bot = hTop(x, y) - 1; else return null;
  return top > bot + 0.5 ? [bot, top] : null;
};
// Gondeln: elliptischer Querschnitt RY x RZ, runde Spitze vorne, Heck verjuengt
const NY = 54, ZN = 33, RZ = 8, RY = 14, NX0 = 180, LN = 135;
const prof = (x: number, r: number) => x < 0 || x > LN ? 0 : x < 18 ? r * Math.sqrt(Math.max(0, 1 - sq((18 - x) / 18))) : x < LN - 30 ? r : r - 0.45 * r * (x - LN + 30) / 30;
const colN = (x: number, y: number, sg: number) => {
  const xl = x - NX0, yl = y - sg * NY, ry = prof(xl, RY);
  if (Math.abs(yl) >= ry) return null;
  const hh = prof(xl, RZ) * Math.sqrt(1 - sq(yl / ry));
  return hh >= MINH ? [ZN - hh, ZN + hh] : null;
};
const merge = (iv: number[][]): number[] | null | "gap" => {
  if (!iv.length) return null;
  iv.sort((a, b) => a[0] - b[0]);
  const cur = [...iv[0]];
  for (const v of iv.slice(1)) { if (v[0] > cur[1] + 1e-6) return "gap"; cur[1] = Math.max(cur[1], v[1]); }
  return cur;
};
const colS = (x: number, y: number) => sIn(x, y) ? [sBot(x, y), sTop(x, y)] : null;
const colH = (x: number, y: number) => { const iv: number[][] = []; if (hIn(x, y)) iv.push([hBot(x, y), hTop(x, y)]); const n = neck(x, y); if (n) iv.push(n); return merge(iv); };
const col = (x: number, y: number) => { const iv: number[][] = []; const s = colS(x, y), hh = colH(x, y);
  if (s) iv.push(s); if (hh === "gap") return "gap"; if (hh) iv.push(hh); return merge(iv); };

// ---------- Platten ----------
const intervals = (f: (u: number) => boolean, u0: number, u1: number) => {
  const out: number[][] = []; let start = NaN;
  for (let u = u0; u <= u1 + 1e-9; u += 0.25) {
    const ins = f(u);
    if (ins && isNaN(start)) start = u;
    if (!ins && !isNaN(start)) { out.push([start, u - 0.25]); start = NaN; }
  }
  if (!isNaN(start)) out.push([start, u1]);
  return out;
};
type Notch = { c: number, m: number, top: boolean };
type Grid = "S" | "H" | "NL" | "NR" | "";
type Piece = { name: string, kind: "F" | "R", grid: Grid, pos: number, u0: number, u1: number, notches: Notch[], slotTop?: boolean };
const XP = [225, 273];                                 // Rumpfspanten mit Streben zu den Gondeln
const sgOf = (g: Grid) => g === "NR" ? 1 : -1;
const fcol = (f: Piece, y: number) => {
  const c = f.grid === "S" ? colS(f.pos, y) : f.grid === "H" ? colH(f.pos, y) : colN(f.pos, y, sgOf(f.grid));
  return c === "gap" ? null : c;
};
const rcol = (r: Piece, x: number) => (r.grid === "" ? col(x, r.pos) : colN(x, r.pos, sgOf(r.grid))) as number[];
const fdefs: { g: Grid, x: number, name: string }[] = [];
for (let x = 5; x <= 157; x += PITCH) fdefs.push({ g: "S", x, name: `F${String(x).padStart(3, "0")}` });     // Untertasse
for (let x = 129; x <= 305; x += PITCH) fdefs.push({ g: "H", x, name: `F${String(x).padStart(3, "0")}` });   // Rumpf, um 4 mm versetzt
for (const g of ["NL", "NR"] as Grid[]) for (let x = 185; x <= NX0 + LN - 2; x += PITCH) fdefs.push({ g, x, name: `${g}${x}` });
let frames: Piece[] = fdefs.map(({ g, x, name }) => {
  const p: Piece = { name, kind: "F", grid: g, pos: x, u0: 0, u1: 0, notches: [] };
  if (g === "H") for (let y = -120; y <= 120; y += 0.25) check(colH(x, y) !== "gap", `Spant ${name} hat eine Luecke bei y=${y}`);
  const iv = intervals(y => !!fcol(p, y), -120, 120);
  check(iv.length <= 1, `Spant ${name} hat ${iv.length} Inseln`);
  if (iv.length) { p.u0 = iv[0][0]; p.u1 = iv[0][1]; }
  return p;
}).filter(p => p.u1 > p.u0);
let ribs: Piece[] = [];
const gaps: string[] = [];
const RIBS: number[] = [0]; for (let y = PITCH; y <= 100; y += PITCH) RIBS.push(y, -y);
for (const y of RIBS) {
  for (let x = -2; x <= HX1 + 2; x += 0.25) if (col(x, y) === "gap") { gaps.push(`y=${y} x=${x}`); break; }
  const iv = intervals(x => col(x, y) !== null, -2, HX1 + 2);
  iv.forEach((r, k) => ribs.push({ name: `R${y < 0 ? "m" : y > 0 ? "p" : ""}${Math.abs(y)}${iv.length > 1 ? "ab"[k] : ""}`,
    kind: "R", grid: "", pos: y, u0: r[0], u1: r[1], notches: [] }));
}
for (const g of ["NL", "NR"] as Grid[]) [-7, 0, 7].forEach((d, i) => {
  const y = sgOf(g) * (NY + d);
  const iv = intervals(x => !!colN(x, y, sgOf(g)), NX0 - 1, NX0 + LN + 1);
  check(iv.length === 1, `Gondelrippe ${g}${i + 1} hat ${iv.length} Inseln`);
  ribs.push({ name: `${g}${i + 1}`, kind: "R", grid: g, pos: y, u0: iv[0][0], u1: iv[0][1], notches: [] });
});
check(gaps.length === 0, `Rippe nicht zusammenhaengend: ${gaps.join("; ")}`);

// Kreuzungen; Platten, die genau an einer Kreuzung enden, werden gekuerzt (die kleinere Kuerzung gewinnt)
const M = SLOT / 2 + 1;
const covers = (p: Piece, c: number) => p.u0 <= c - M && p.u1 >= c + M;
const touches = (p: Piece, c: number) => p.u0 < c + T / 2 && p.u1 > c - T / 2;
const sameGrid = (f: Piece, r: Piece) => (r.grid === "") === (f.grid === "S" || f.grid === "H") && (r.grid === "" || r.grid === f.grid);
const crossOf = (f: Piece, r: Piece) => sameGrid(f, r) && touches(f, r.pos) && touches(r, f.pos) && [-T / 2, 0, T / 2].some(d => !!fcol(f, r.pos + d));
const trims = (p: Piece, c: number) => {
  const o: { cost: number, apply: () => void }[] = [];
  if (p.u1 > c - T / 2 - CLR && p.u1 < c + M) { const v = c - T / 2 - CLR; o.push({ cost: p.u1 - v, apply: () => { p.u1 = v; } }); }
  if (p.u0 < c + T / 2 + CLR && p.u0 > c - M) { const v = c + T / 2 + CLR; o.push({ cost: v - p.u0, apply: () => { p.u0 = v; } }); }
  return o;
};
let trimmed = 0;
const dropped: string[] = [];
for (let round = 0; round < 10; round++) {
  for (let it = 0; it < 50; it++) {
    let changed = false;
    for (const f of frames) for (const r of ribs) {
      if (!crossOf(f, r) || (covers(f, r.pos) && covers(r, f.pos))) continue;
      const opts = [...trims(f, r.pos), ...trims(r, f.pos)].sort((a, b) => a.cost - b.cost);
      check(opts.length > 0, `keine Loesung fuer ${f.name} x ${r.name}`);
      opts[0].apply(); trimmed++; changed = true;
    }
    if (!changed) break;
  }
  const nf = frames.length + ribs.length;
  const keepR = (r: Piece) => frames.filter(f => crossOf(f, r)).length >= 2 && r.u1 - r.u0 >= 8;
  const keepF = (f: Piece) => ribs.filter(r => crossOf(f, r)).length >= 2 && f.u1 - f.u0 >= 8;
  dropped.push(...ribs.filter(r => !keepR(r)).map(r => r.name), ...frames.filter(f => !keepF(f)).map(f => f.name));
  ribs = ribs.filter(keepR); frames = frames.filter(keepF);
  if (frames.length + ribs.length === nf) break;
}

// Schlitzrichtung je Spant und Kerben
const problems: string[] = [];
let crossings = 0;
for (const f of frames) {
  const xs = ribs.filter(r => crossOf(f, r));
  let canBottom = true, canTop = true;
  for (const r of xs) {
    if (!covers(f, r.pos) || !covers(r, f.pos)) { problems.push(`Kante: ${f.name} x ${r.name}`); continue; }
    const fc = fcol(f, r.pos)!, rc = rcol(r, f.pos);
    if (rc[1] > fc[1] + 0.3) canBottom = false;   // Rippe geht ueber dem Spant weiter -> Spant nicht von unten schlitzen
    if (rc[0] < fc[0] - 0.3) canTop = false;      // Rippe geht unter dem Spant weiter -> Spant nicht von oben schlitzen
    if ((fc[1] - fc[0]) / 2 < 1.5 * T) problems.push(`Steg zu duenn: ${f.name} x ${r.name} (${((fc[1] - fc[0]) / 2).toFixed(1)} mm)`);
  }
  const wantTop = (f.grid === "H" && XP.includes(f.pos)) || f.grid === "NL" || f.grid === "NR";
  if (wantTop ? !canTop : !canBottom && !canTop) { problems.push(`${f.name}: keine passende Schlitzrichtung`); continue; }
  f.slotTop = wantTop || !canBottom;
  for (const r of xs) {
    // Schlitzgrund ueber die ganze Schlitzbreite beider Platten bestimmen (Konturen koennen dort springen)
    let lo = -Infinity, hi = Infinity;
    for (let d = -h - 0.5; d <= h + 0.5 + 1e-9; d += 0.25) {
      const a = fcol(f, r.pos + d), b = rcol(r, f.pos + d);
      if (a) { lo = Math.max(lo, a[0]); hi = Math.min(hi, a[1]); }
      if (b) { lo = Math.max(lo, b[0]); hi = Math.min(hi, b[1]); }
    }
    if ((hi - lo) / 2 < 1.5 * T) { problems.push(`Steg zu duenn ueber Schlitzbreite: ${f.name} x ${r.name}`); continue; }
    const m = (lo + hi) / 2;
    f.notches.push({ c: r.pos, m, top: f.slotTop }); r.notches.push({ c: f.pos, m, top: !f.slotTop }); crossings++;
  }
}
check(problems.length === 0, problems.join("; "));

// Kontur mit Schlitzen
const chain = (p: Piece, f: (u: number) => number, notches: Notch[]) => {
  let us: number[] = [];
  for (let u = p.u0; u < p.u1; u += STEP) us.push(u);
  us.push(p.u1);
  us = us.filter(u => !notches.some(n => Math.abs(u - n.c) <= h + 0.3));
  const pts: number[][] = [];
  const edges = notches.flatMap(n => [{ u: n.c - h, n, left: true }, { u: n.c + h, n, left: false }]);
  const all = [...us.map(u => ({ u, n: null as any, left: false })), ...edges].sort((a, b) => a.u - b.u);
  for (const e of all) {
    if (!e.n) pts.push([e.u, f(e.u)]);
    else if (e.left) pts.push([e.u, f(e.u)], [e.u, e.n.m]);
    else pts.push([e.u, e.n.m], [e.u, f(e.u)]);
  }
  return pts;
};
const outline = (p: Piece) => {
  const tf = p.kind === "F" ? (u: number) => fcol(p, u)![1] : (u: number) => rcol(p, u)[1];
  const bf = p.kind === "F" ? (u: number) => fcol(p, u)![0] : (u: number) => rcol(p, u)[0];
  const pts = [...chain(p, tf, p.notches.filter(n => n.top)), ...chain(p, bf, p.notches.filter(n => !n.top)).reverse()];
  const out: number[][] = [];
  for (const q of pts) { const l = out[out.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-3) out.push(q); }
  if (Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-3) out.pop();
  return out;
};
const area = (pts: number[][]) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const centroid = (pts: number[][]) => {
  let a = 0, cx = 0, cy = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; });
  return [cx / (3 * a), cy / (3 * a)];
};

// ---------- Pose und Staender ----------
// Der Rumpfspant LEG_X bekommt ein Bein, das in den Turm der Laengsfuss-Platte S1 gesteckt wird.
// S2/S3 sind Querfuesse, die S1 von unten tragen (gleiches Steckprinzip wie beim Kampfjet).
const NOSE_UP = 10, BANK = 15;      // Grad: Steigflug und Schraeglage
const GAP_Z = 40;                   // tiefster Punkt des Schiffs ueber dem Tisch
const LEG_X = 145, LEG_W1 = 20, LEG_W2 = 14, LEG_START = 4; // Beinspant, Breite oben/unten, Beinbeginn unter der Rumpfachse
const ENGAGE = 16, TOWER_W = 16;    // Steckzone Bein/Turm, Turmbreite
const BASE_H = 16, BASE_W = 140, BASE_MARGIN = 90, FOOT_Z = 4;
const th = NOSE_UP * Math.PI / 180, ph = BANK * Math.PI / 180;
const Rot = (p: number[]) => {
  const [x, y, z] = p, y1 = y * Math.cos(ph) - z * Math.sin(ph), z1 = y * Math.sin(ph) + z * Math.cos(ph);
  return [x * Math.cos(th) + z1 * Math.sin(th), y1, -x * Math.sin(th) + z1 * Math.cos(th)];
};
const tr = [0, 0, 0];
const W = (p: number[]) => { const r = Rot(p); return [r[0] + tr[0], r[1] + tr[1], r[2] + tr[2]]; };
const toShip = (p: Piece, u: number, v: number) => p.kind === "F" ? [p.pos, u, v] : [u, p.pos, v];
const planeOf = (p: Piece) => ({ origin: W(toShip(p, 0, 0)), x_dir: Rot(p.kind === "F" ? [0, 1, 0] : [1, 0, 0]), y_dir: Rot([0, 0, 1]) });
const isStrutNacelle = (p: Piece) => p.kind === "F" && (p.grid === "NL" || p.grid === "NR") && XP.includes(p.pos);

const shapes = [...frames, ...ribs].map(p => ({ p, pts: outline(p) }));
// Kontur pruefen: keine NaN, keine Selbstueberschneidung (sonst gibt ein Extrude mehrere Koerper)
const segX = (a: number[], b: number[], c: number[], d: number[]) => {
  const o = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9;
};
const bad: string[] = [];
for (const { p, pts } of shapes) {
  if (pts.some(q => !isFinite(q[0]) || !isFinite(q[1]))) { bad.push(`${p.name}: NaN`); continue; }
  const L = pts.length;
  outer: for (let i = 0; i < L; i++) for (let j = i + 2; j < L; j++) {
    if (i === 0 && j === L - 1) continue;
    if (segX(pts[i], pts[(i + 1) % L], pts[j], pts[(j + 1) % L])) { bad.push(`${p.name}: kreuzt bei ${pts[i].map(v => v.toFixed(1))} / ${pts[j].map(v => v.toFixed(1))}`); break outer; }
  }
}
check(bad.length === 0, bad.join("; "));

// Streben: Rumpfspant XP -> Gondelspant XP (ein Teil)
const quad = (P: number[], Q: number[], hw2: number) => {
  const dl = Math.hypot(Q[0] - P[0], Q[1] - P[1]), nv = [-(Q[1] - P[1]) / dl * hw2, (Q[0] - P[0]) / dl * hw2];
  return [[P[0] + nv[0], P[1] + nv[1]], [Q[0] + nv[0], Q[1] + nv[1]], [Q[0] - nv[0], Q[1] - nv[1]], [P[0] - nv[0], P[1] - nv[1]]];
};
const struts: { f: Piece, g: Grid, st: number[][], npts: number[][] }[] = [];
for (const k of XP) {
  const f = frames.find(q => q.grid === "H" && q.pos === k)!;
  check(!!f && f.slotTop === true, `Strebenspant x=${k} fehlt oder ist nicht von oben geschlitzt`);
  for (const sg of [1, -1]) {
    const g: Grid = sg > 0 ? "NR" : "NL";
    const nf = shapes.find(s => s.p.grid === g && s.p.pos === k);
    check(!!nf, `Gondelspant ${g}${k} fehlt`);
    const P0 = [sg * Math.min(14, hw(k) - 3), 0.6 * hbot(k)], P1 = [sg * NY, ZN - 0.6 * prof(k - NX0, RZ)];
    const st = quad(P0, P1, 3.5);
    for (let i = 0; i < 4; i++) for (let t = 0; t <= 1; t += 0.02) {
      const a = st[i], b = st[(i + 1) % 4], q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      for (const nt of [...f.notches, ...nf!.p.notches]) if (Math.abs(q[0] - nt.c) <= h + 0.5) check(q[1] < nt.m - 0.5, `Strebe ${f.name}/${g} trifft Schlitz bei y=${nt.c}`);
    }
    struts.push({ f, g, st, npts: nf!.pts });
  }
}

// Bein im Spant LEG_X: Achse zeigt in der Welt "nach unten" (in der Spantebene), Breite liegt in Welt-y
let minz = Infinity;
for (const { p, pts } of shapes) for (const q of pts) minz = Math.min(minz, Rot(toShip(p, q[0], q[1]))[2]);
for (const s of struts) for (const q of s.st) minz = Math.min(minz, Rot([s.f.pos, q[0], q[1]])[2]);
const legFrame = frames.find(f => f.grid === "H" && f.pos === LEG_X)!;
check(!!legFrame && legFrame.slotTop === true, `Beinspant x=${LEG_X} fehlt oder ist nicht von oben geschlitzt`);
const d = [-Math.sin(ph), -Math.cos(ph)], e = [Math.cos(ph), -Math.sin(ph)];
const S0 = [LEG_START * d[0], LEG_START * d[1]];
const Sw = Rot([LEG_X, S0[0], S0[1]]);
tr[2] = GAP_Z - minz;
const LL = (Sw[2] + tr[2] - FOOT_Z) / Math.cos(th);
tr[0] = -(Sw[0] - LL * Math.sin(th));
const lw = (s: number) => LEG_W1 / 2 + (LEG_W2 - LEG_W1) / 2 * s / LL;
const Q = (s: number, w: number) => [S0[0] + s * d[0] + w * e[0], S0[1] + s * d[1] + w * e[1]];
const legPts = [Q(0, -lw(0)), Q(LL, -lw(LL)), Q(LL, -h), Q(LL - ENGAGE, -h), Q(LL - ENGAGE, h), Q(LL, h), Q(LL, lw(LL)), Q(0, lw(0))];
for (let k = 0; k <= 40; k++) {   // Bein-Oberkante muss im Spant liegen und unter allen Schlitzen bleiben
  const [u, v] = Q(0, -lw(0) + 2 * lw(0) * k / 40);
  const fc = fcol(legFrame, u);
  check(!!fc && v > fc[0] + 0.5, `Beinoberkante ausserhalb des Spants bei u=${u.toFixed(1)}`);
  for (const nt of legFrame.notches) if (Math.abs(u - nt.c) <= h + 0.5) check(v < nt.m - 0.5, `Bein trifft Schlitz bei u=${nt.c}`);
}

// Schwerpunkt Schiff + Bein (gleiche Dicke -> Flaeche ~ Masse)
let A = 0, cg = [0, 0, 0];
const addCg = (a: number, w: number[]) => { A += a; cg = cg.map((c, i) => c + a * w[i]); };
for (const { p, pts } of shapes) { const c = centroid(pts); addCg(area(pts), W(toShip(p, c[0], c[1]))); }
for (const s of struts) { const c = centroid(s.st); addCg(area(s.st), W([s.f.pos, c[0], c[1]])); }
{ const c = centroid(legPts); addCg(area(legPts), W([LEG_X, c[0], c[1]])); }
const cgShip = cg.map(c => c / A);

// Fuss: Laengsplatte S1 (Ebene XZ, y=0) mit schraegem Turm, Querfuesse S2/S3 (Ebene YZ)
const xa = Math.min(0, cgShip[0]) - BASE_MARGIN, xb = Math.max(0, cgShip[0]) + BASE_MARGIN;
const xq = [xa + 10, xb - 10];
const bar: number[][] = [[xa, 0]];
for (const x of xq) bar.push([x - h, 0], [x - h, BASE_H / 2], [x + h, BASE_H / 2], [x + h, 0]);
bar.push([xb, 0], [xb, BASE_H - 5], [xb - 5, BASE_H], [xa + 5, BASE_H], [xa, BASE_H - 5]);
const up = [Math.sin(th), Math.cos(th)], nn = [Math.cos(th), -Math.sin(th)];
const Tq = (s: number, w: number) => [s * up[0] + w * nn[0], FOOT_Z + s * up[1] + w * nn[1]];
const STOP = 2 * ENGAGE, tw = TOWER_W / 2;
const tower = [Tq(0, -tw), Tq(STOP, -tw), Tq(STOP, -h), Tq(ENGAGE, -h), Tq(ENGAGE, h), Tq(STOP, h), Tq(STOP, tw), Tq(0, tw)];
check(Tq(ENGAGE, 0)[1] - h * Math.sin(th) > BASE_H + 0.5, "Turmschlitz beginnt unter der Oberkante von S1");
const cross = [[-BASE_W / 2, 0], [BASE_W / 2, 0], [BASE_W / 2, BASE_H - 6], [BASE_W / 2 - 6, BASE_H], [h, BASE_H], [h, BASE_H / 2],
               [-h, BASE_H / 2], [-h, BASE_H], [-BASE_W / 2 + 6, BASE_H], [-BASE_W / 2, BASE_H - 6]];

// ---------- Bauen ----------
const parts: { name: string, face: number[] }[] = [];
let n = 0;
const ext = (name: string, plane: any, raw: number[][], join?: string, tag = "") => {
  const pts = raw.filter((q, i) => { const p = raw[(i + raw.length - 1) % raw.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6; });
  sketch.create({ plane, name: `S_${name}${join ? "_" + tag : ""}` });
  sketch.line({ points: pts, closed: true, infer: false });
  sketch.finish({});
  if (join) solid.extrude({ distance: T, direction: "symmetric", operation: "join", targets: [join], name: `${join}_${tag}` }, { expect: { bodies: n } });
  else { n++; solid.extrude({ distance: T, direction: "symmetric", name, body_name: name }, { expect: { bodies: n } }); }
};
for (const { p, pts } of shapes) {
  if (isStrutNacelle(p)) continue;                     // wird unten mit dem Rumpfspant verbunden
  ext(p.name, planeOf(p), pts);
  if (p === legFrame) ext(p.name, planeOf(p), legPts, p.name, "Bein");
  const cands = Array.from({ length: 41 }, (_, k) => p.u0 + (p.u1 - p.u0) * k / 40)
    .sort((a, b) => Math.abs(a - (p.u0 + p.u1) / 2) - Math.abs(b - (p.u0 + p.u1) / 2));
  const u = cands.find(c => p.notches.every(q => Math.abs(c - q.c) > h + 0.5))!;
  const cc = p.kind === "F" ? fcol(p, u)! : rcol(p, u);
  parts.push({ name: p.name, face: W(p.kind === "F" ? [p.pos + T / 2, u, (cc[0] + cc[1]) / 2] : [u, p.pos + T / 2, (cc[0] + cc[1]) / 2]) });
}
for (const s of struts) {
  const nfp = shapes.find(q => q.p.grid === s.g && q.p.pos === s.f.pos)!.p;
  ext(s.f.name, planeOf(s.f), s.st, s.f.name, `Strebe${s.g}`);
  ext(s.f.name, planeOf(nfp), s.npts, s.f.name, `${s.g}`);
}
ext("S1", { origin: [0, 0, 0], x_dir: [1, 0, 0], y_dir: [0, 0, 1] }, bar);
ext("S1", { origin: [0, 0, 0], x_dir: [1, 0, 0], y_dir: [0, 0, 1] }, tower, "S1", "Turm");
parts.push({ name: "S1", face: [xa + 25, T / 2, BASE_H * 0.75] });
xq.forEach((x, i) => {
  ext(`S${i + 2}`, { origin: [x, 0, 0], x_dir: [0, 1, 0], y_dir: [0, 0, 1] }, cross);
  parts.push({ name: `S${i + 2}`, face: [x + T / 2, BASE_W / 4, BASE_H / 3] });
});

// ---------- Pruefen ----------
const intf = cmd("inspect.interference", {});
check(intf.count === 0, `Ueberschneidungen: ${JSON.stringify(intf.interferences.slice(0, 5))}`);
const ex = expect({ bodies: n });
for (const c of [[...centroid(bar), area(bar)], [...centroid(tower), area(tower)]]) addCg(c[2], [c[0], 0, c[1]]);
xq.forEach(x => { const c = centroid(cross); addCg(area(cross), [x, c[0], c[1]]); });
const cgAll = cg.map(c => c / A);
const margin = Math.min(cgAll[0] - xa, xb - cgAll[0], BASE_W / 2 - Math.abs(cgAll[1]));
check(margin > 20, `Schwerpunkt zu nah am Rand der Standflaeche (${margin.toFixed(1)} mm)`);
if (OUT) for (const p of parts) cmd("file.export_face_dxf", { body: p.name, point: p.face, path: `${OUT}/${p.name}.dxf` });
({ bodies: n, frames: frames.length, ribs: ribs.length, crossings, trimmed, dropped, leg_length: LL, cg_ship: cgShip, cg_all: cgAll,
   footprint: [[xa, xb], [-BASE_W / 2, BASE_W / 2]], cg_margin: margin, bbox: ex.measured.bbox, exported: OUT ? parts.length : 0 })
