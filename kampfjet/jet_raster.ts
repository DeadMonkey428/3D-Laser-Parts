// Stealth-Jet im F-35-Stil (eigene, vereinfachte Form) als Steck-Raster fuer den Laser.
// SolidCraft run_script. Masse in mm. x = Laengsachse (Nase bei 0), y = Spannweite, z = hoch (0 = Fluegelebene).
// Rippen (laengs, Ebene XZ) haben Schlitze von unten, Spanten (quer, Ebene YZ) von oben.
// ponytail: stilisiert, Fluegel/Leitwerk bewusst dicker (Steg >= 1.5*T), Seitenleitwerke senkrecht statt angestellt.

const T = 2.0;      // Plattenstaerke (2 mm Sperrholz)
const SLOT = 2.0;   // Schlitzbreite nominal; Laser-Kerf macht ihn etwas weiter -> Passprobe schneiden
const PITCH = 8;    // Rasterabstand
const STEP = 1;     // Abtastschritt der Kontur
const CLR = 0.5;    // Abstand, wenn eine Platte vor einer Kreuzung gekuerzt wird
const MINH = 1.5 * T + 0.1; // kleinste halbe Dicke, damit neben jedem Schlitz >= 1.5*T Steg bleibt
const OUT = "C:/Users/Tom/AppData/Local/Temp/solidcraft-mcp-13668-24c8b684/dxf_lw"; // DXF-Ziel ("" = kein Export)
const FRAMES: number[] = []; for (let x = 20; x <= 300; x += PITCH) FRAMES.push(x);
const RIBS: number[] = [0]; for (let y = PITCH; y < 100; y += PITCH) RIBS.push(y, -y);
const FIN_Y = 24, FIN_H = 36;  // FIN_Y muss eine Rippenposition sein
const WING = [[110, 0], [190, 100], [212, 100], [232, 0]];   // LE-Wurzel, LE-Spitze, TE-Spitze, TE-Wurzel
const STAB = [[238, 0], [282, 64], [300, 64], [306, 0]];
// Rumpf-Stationen: x, halbe Breite, Hoehe oben, Hoehe unten (ab 300: Schubduese)
const ST = [[0, 0, 0, 0], [10, 5, 3, 2.5], [20, 8, 6, 4], [35, 11, 9, 5.5], [50, 14, 11, 7], [65, 18, 14, 8], [80, 22, 17, 9],
            [95, 25, 18.5, 9.5], [110, 26, 19, 10], [140, 27, 18, 10], [170, 27, 17, 9.5], [200, 26, 16, 9], [225, 26, 14.5, 8.5],
            [250, 26, 13, 8], [265, 25, 11.5, 7.5], [280, 22, 10, 7], [290, 19, 9, 6.5], [300, 15, 8, 6], [306, 10, 6.5, 5.5], [312, 8, 5.5, 5]];
const XEND = ST[ST.length - 1][0];

const table = (x: number, k: number) => {
  if (x < 0 || x > XEND) return 0;
  for (let i = 1; i < ST.length; i++) if (x <= ST[i][0]) {
    const a = ST[i - 1], b = ST[i], f = (x - a[0]) / (b[0] - a[0]);
    return a[k] + f * (b[k] - a[k]);
  }
  return 0;
};
// Lage in der Flaeche: -1 = ausserhalb, sonst Sehnenanteil 0 (Vorderkante) .. 1 (Hinterkante)
const chordPos = (x: number, ay: number, Q: number[][]) => {
  const tip = Q[1][1];
  if (ay > tip) return -1;
  const f = ay / tip, le = Q[0][0] + f * (Q[1][0] - Q[0][0]), te = Q[3][0] + f * (Q[2][0] - Q[3][0]);
  return x >= le && x <= te ? (x - le) / (te - le) : -1;
};
const profile = (xi: number) => 0.7 + 0.3 * Math.sin(Math.PI * xi);   // duenner an Vorder-/Hinterkante
const base = (x: number, y: number) => {          // halbe Dicke der "Platte" (0 = ausserhalb)
  const ay = Math.abs(y), w = table(x, 1);
  let b = 0;
  const cw = chordPos(x, ay, WING), cs = chordPos(x, ay, STAB);
  if (cw >= 0) b = Math.max(b, MINH, (3.6 + 2.4 * (1 - ay / 100)) * profile(cw));
  if (cs >= 0) b = Math.max(b, MINH, (3.3 + 1.2 * (1 - ay / 64)) * profile(cs));
  if (ay < w) b = Math.max(b, Math.min(3.5, w * 0.5));
  return b;
};
// Lufteinlauf: Wulst seitlich hinter der Haube, vorne mit scharfer Lippe
const intake = (x: number, y: number) => {
  if (x < 82 || x > 190) return 0;
  const w = table(x, 1), yc = w - 7, d = (Math.abs(y) - yc) / 7;
  if (Math.abs(d) >= 1) return 0;
  const hx = x < 100 ? 6 * (0.5 + 0.5 * (x - 82) / 18) : x < 140 ? 6 : 6 * (190 - x) / 50;
  return hx * Math.sqrt(1 - d * d);
};
const sOf = (x: number, y: number) => { const w = table(x, 1); return w > 0 ? Math.abs(y) / w : 2; };
const ellTop = (x: number, y: number) => { const s = sOf(x, y); return s < 1 ? Math.sqrt(1 - s * s) : 0; };
const ellBot = (x: number, y: number) => { const s = sOf(x, y); return s < 1 ? Math.sqrt(1 - Math.pow(s, 4)) : 0; }; // flacher Bauch
const canopy = (x: number, y: number) =>
  x > 35 && x < 115 && Math.abs(y) < 9 ? 9 * Math.sin(Math.PI * (x - 35) / 80) * Math.sqrt(1 - Math.pow(y / 9, 2)) : 0;
const top = (x: number, y: number) => base(x, y) + Math.max(table(x, 2) * ellTop(x, y), intake(x, y)) + canopy(x, y);
const bot = (x: number, y: number) => -(base(x, y) + table(x, 3) * ellBot(x, y));
const fin = (x: number) => x < 228 || x > 290 ? 0 : x < 262 ? FIN_H * (x - 228) / 34 : x < 282 ? FIN_H : FIN_H * (290 - x) / 8;

// Intervalle mit Material entlang einer Linie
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

type Piece = { name: string, kind: "F" | "R", pos: number, u0: number, u1: number, notches: { c: number, m: number }[] };
const frames: Piece[] = FRAMES.map(x => {
  const iv = intervals(y => base(x, y) > 0, -120, 120);
  check(iv.length === 1, `Spant x=${x} hat ${iv.length} Inseln`);
  return { name: `F${String(x).padStart(3, "0")}`, kind: "F", pos: x, u0: iv[0][0], u1: iv[0][1], notches: [] };
});
let ribs: Piece[] = [];
for (const y of RIBS) {
  const iv = intervals(x => base(x, y) > 0, 0, XEND + 5);
  iv.forEach((r, k) => ribs.push({ name: `R${y < 0 ? "m" : y > 0 ? "p" : ""}${Math.abs(y)}${iv.length > 1 ? "abc"[k] : ""}`,
    kind: "R", pos: y, u0: r[0], u1: r[1], notches: [] }));
}

// Kreuzungen; Platten, die genau an einer Kreuzung enden, werden gekuerzt (die kleinere Kuerzung gewinnt)
const M = SLOT / 2 + 1;
const covers = (p: Piece, c: number) => p.u0 <= c - M && p.u1 >= c + M;
const touches = (p: Piece, c: number) => p.u0 < c + T / 2 && p.u1 > c - T / 2;
const crossOf = (f: Piece, r: Piece) => touches(f, r.pos) && touches(r, f.pos);
const trims = (p: Piece, c: number) => {
  const o: { cost: number, apply: () => void }[] = [];
  if (p.u1 > c - T / 2 - CLR && p.u1 < c + M) { const v = c - T / 2 - CLR; o.push({ cost: p.u1 - v, apply: () => { p.u1 = v; } }); }
  if (p.u0 < c + T / 2 + CLR && p.u0 > c - M) { const v = c + T / 2 + CLR; o.push({ cost: v - p.u0, apply: () => { p.u0 = v; } }); }
  return o;
};
let trimmed = 0;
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
const crossCount = (r: Piece) => frames.filter(f => crossOf(f, r)).length;
const dropped = ribs.filter(r => crossCount(r) < 2 || r.u1 - r.u0 < 8).map(r => r.name);
ribs = ribs.filter(r => crossCount(r) >= 2 && r.u1 - r.u0 >= 8);
const problems: string[] = [];
let crossings = 0;
for (const f of frames) for (const r of ribs) {
  if (!crossOf(f, r)) continue;
  if (!covers(f, r.pos) || !covers(r, f.pos)) { problems.push(`Kante: ${f.name} x ${r.name}`); continue; }
  const t = top(f.pos, r.pos), b = bot(f.pos, r.pos), m = (t + b) / 2;
  if ((t - b) / 2 < 1.5 * T) problems.push(`Steg zu duenn: ${f.name} x ${r.name} (${((t - b) / 2).toFixed(1)} mm)`);
  f.notches.push({ c: r.pos, m }); r.notches.push({ c: f.pos, m }); crossings++;
}
check(problems.length === 0, problems.join("; "));

// Kontur mit Schlitzen
const chain = (p: Piece, f: (u: number) => number) => {
  const h = SLOT / 2;
  let us: number[] = [];
  for (let u = p.u0; u < p.u1; u += STEP) us.push(u);
  us.push(p.u1);
  us = us.filter(u => !p.notches.some(n => Math.abs(u - n.c) <= h + 0.3));
  const pts: number[][] = [];
  const edges = p.notches.flatMap(n => [{ u: n.c - h, n, left: true }, { u: n.c + h, n, left: false }]);
  const all = [...us.map(u => ({ u, n: null as any, left: false })), ...edges].sort((a, b) => a.u - b.u);
  for (const e of all) {
    if (!e.n) pts.push([e.u, f(e.u)]);
    else if (e.left) pts.push([e.u, f(e.u)], [e.u, e.n.m]);
    else pts.push([e.u, e.n.m], [e.u, f(e.u)]);
  }
  return pts;
};
const outline = (p: Piece) => {
  const y = p.pos;
  const tf = p.kind === "F" ? (u: number) => top(p.pos, u) : (u: number) => top(u, y) + (Math.abs(y) === FIN_Y ? fin(u) : 0);
  const bf = p.kind === "F" ? (u: number) => bot(p.pos, u) : (u: number) => bot(u, y);
  const tp = p.kind === "F" ? chain(p, tf) : chain({ ...p, notches: [] }, tf);    // Spanten: Schlitz oben
  const bp = p.kind === "R" ? chain(p, bf) : chain({ ...p, notches: [] }, bf);    // Rippen: Schlitz unten
  const pts = [...tp, ...bp.reverse()];
  const out: number[][] = [];
  for (const q of pts) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-3) out.push(q);
  }
  if (Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-3) out.pop();
  return out;
};
const area = (pts: number[][]) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;


// ---------- Pose und Staender ----------
// Der Spant LEG_X bekommt ein Bein, das in die Laengsfuss-Platte S1 (mit schraegem Turm) gesteckt wird.
// S2/S3 sind Querfuesse, die S1 von unten tragen. Alles im gleichen Steckprinzip.
const NOSE_UP = 20, BANK = 25;      // Grad: Steigflug und Schraeglage
const GAP_Z = 40;                   // tiefster Punkt des Jets ueber dem Tisch
const LEG_X = 180, LEG_W1 = 20, LEG_W2 = 14, LEG_START = 4; // Beinspant, Breite oben/unten, Beinbeginn unter Rumpfmitte
const ENGAGE = 16, TOWER_W = 16;    // Steckzone Bein/Turm, Turmbreite
const BASE_H = 16, BASE_W = 120, BASE_MARGIN = 75, FOOT_Z = 4;
const th = NOSE_UP * Math.PI / 180, ph = BANK * Math.PI / 180;
const Rot = (p: number[]) => {
  const [x, y, z] = p, y1 = y * Math.cos(ph) - z * Math.sin(ph), z1 = y * Math.sin(ph) + z * Math.cos(ph);
  return [x * Math.cos(th) + z1 * Math.sin(th), y1, -x * Math.sin(th) + z1 * Math.cos(th)];
};
const tr = [0, 0, 0];
const W = (p: number[]) => { const r = Rot(p); return [r[0] + tr[0], r[1] + tr[1], r[2] + tr[2]]; };
const toJet = (p: Piece, u: number, v: number) => p.kind === "F" ? [p.pos, u, v] : [u, p.pos, v];
const centroid = (pts: number[][]) => {
  let a = 0, cx = 0, cy = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; });
  return [cx / (3 * a), cy / (3 * a)];
};

const jet = [...frames, ...ribs].map(p => ({ p, pts: outline(p) }));
let minz = Infinity;
for (const j of jet) for (const q of j.pts) minz = Math.min(minz, Rot(toJet(j.p, q[0], q[1]))[2]);

// Bein im Spant LEG_X: Achse zeigt in der Welt "nach unten" (in der Spantebene), Breite liegt in Welt-y
const legFrame = frames.find(f => f.pos === LEG_X)!;
check(!!legFrame, `kein Spant bei x=${LEG_X}`);
const d = [-Math.sin(ph), -Math.cos(ph)], e = [Math.cos(ph), -Math.sin(ph)];
const S = [LEG_START * d[0], LEG_START * d[1]];
const Sw = Rot([LEG_X, S[0], S[1]]);
tr[2] = GAP_Z - minz;
const L = (Sw[2] + tr[2] - FOOT_Z) / Math.cos(th);
tr[0] = -(Sw[0] - L * Math.sin(th));
const hw = (s: number) => LEG_W1 / 2 + (LEG_W2 - LEG_W1) / 2 * s / L;
const Q = (s: number, w: number) => [S[0] + s * d[0] + w * e[0], S[1] + s * d[1] + w * e[1]];
const h = SLOT / 2;
const legPts = [Q(0, -hw(0)), Q(L, -hw(L)), Q(L, -h), Q(L - ENGAGE, -h), Q(L - ENGAGE, h), Q(L, h), Q(L, hw(L)), Q(0, hw(0))];
// Bein-Oberkante muss im Spant liegen und unter allen Schlitzen bleiben
for (let k = 0; k <= 40; k++) {
  const [u, v] = Q(0, -hw(0) + 2 * hw(0) * k / 40);
  check(v > bot(LEG_X, u) + 0.5, `Beinoberkante ausserhalb des Spants bei u=${u.toFixed(1)}`);
  for (const nt of legFrame.notches) if (Math.abs(u - nt.c) <= h + 0.5) check(v < nt.m - 0.5, `Bein trifft Schlitz bei u=${nt.c}`);
}

// Schwerpunkt Jet + Bein (gleiche Dicke -> Flaeche ~ Masse)
let A = 0, cg = [0, 0, 0];
const addCg = (a: number, w: number[]) => { A += a; cg = cg.map((c, i) => c + a * w[i]); };
for (const j of jet) { const c = centroid(j.pts); addCg(area(j.pts), W(toJet(j.p, c[0], c[1]))); }
{ const c = centroid(legPts); addCg(area(legPts), W([LEG_X, c[0], c[1]])); }
const cgJet = cg.map(c => c / A);

// Fuss: Laengsplatte S1 (Ebene XZ, y=0), Querfuesse S2/S3 (Ebene YZ)
const xa = Math.min(0, cgJet[0]) - BASE_MARGIN, xb = Math.max(0, cgJet[0]) + BASE_MARGIN;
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

// Bauen
const parts: { name: string, face: number[], len: number, hgt: number }[] = [];
let n = 0;
const ext = (name: string, plane: any, pts: number[][], join?: string, tag = "Bein") => {
  sketch.create({ plane, name: `S_${name}${join ? "_" + tag : ""}` });
  sketch.line({ points: pts, closed: true, infer: false });
  sketch.finish({});
  if (join) solid.extrude({ distance: T, direction: "symmetric", operation: "join", targets: [join], name: `${join}_${tag}` }, { expect: { bodies: n } });
  else { n++; solid.extrude({ distance: T, direction: "symmetric", name, body_name: name }, { expect: { bodies: n } }); }
};
const size = (pts: number[][]) => { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
for (const { p, pts } of jet) {
  const du = p.kind === "F" ? [0, 1, 0] : [1, 0, 0];
  ext(p.name, { origin: W(toJet(p, 0, 0)), x_dir: Rot(du), y_dir: Rot([0, 0, 1]) }, pts);
  if (p === legFrame) ext(p.name, { origin: W(toJet(p, 0, 0)), x_dir: Rot(du), y_dir: Rot([0, 0, 1]) }, legPts, p.name);
  const cands = Array.from({ length: 41 }, (_, k) => p.u0 + (p.u1 - p.u0) * k / 40)
    .sort((a, b) => Math.abs(a - (p.u0 + p.u1) / 2) - Math.abs(b - (p.u0 + p.u1) / 2));
  const u = cands.find(c => p.notches.every(q => Math.abs(c - q.c) > SLOT / 2 + 0.5))!;
  const v = p.kind === "F" ? (top(p.pos, u) + bot(p.pos, u)) / 2 : (top(u, p.pos) + bot(u, p.pos)) / 2;
  const sz = size(p === legFrame ? [...pts, ...legPts] : pts);
  parts.push({ name: p.name, face: W(p.kind === "F" ? [p.pos + T / 2, u, v] : [u, p.pos + T / 2, v]), len: sz[0], hgt: sz[1] });
}
ext("S1", { origin: [0, 0, 0], x_dir: [1, 0, 0], y_dir: [0, 0, 1] }, bar);
ext("S1", { origin: [0, 0, 0], x_dir: [1, 0, 0], y_dir: [0, 0, 1] }, tower, "S1");
parts.push({ name: "S1", face: [xa + 25, T / 2, BASE_H * 0.75], len: xb - xa, hgt: Math.max(BASE_H, Tq(STOP, -tw)[1]) });
xq.forEach((x, i) => {
  ext(`S${i + 2}`, { origin: [x, 0, 0], x_dir: [0, 1, 0], y_dir: [0, 0, 1] }, cross);
  parts.push({ name: `S${i + 2}`, face: [x + T / 2, BASE_W / 4, BASE_H / 3], len: BASE_W, hgt: BASE_H });
});

// ---------- Optionale Lenkwaffen (Sidewinder-Stil, stilisiert) ----------
// Spant MS_X bekommt links/rechts einen Pylon unter dem Fluegel (ersetzt den normalen Spant).
// Jede Lenkwaffe = Seitenplatte LW_A (mit Schienen-Lasche fuer den Pylon) + Flachplatte LW_B, laengs ineinander gesteckt.
const MISSILES = true;
const MS_X = 196, MS_Y = 68, MS_DROP = 18;   // Pylon-Spant, Spannweitenposition, Achse unter der Fluegelunterseite
const ML = 70, MR = 4, TAB = 9;              // Laenge, halbe Rumpfhoehe, Laschenhoehe ueber dem Rumpf
let missileMinZ = Infinity;
if (MISSILES) {
  const pf = frames.find(f => f.pos === MS_X)!;
  check(!!pf, `kein Spant bei x=${MS_X}`);
  const planeF = { origin: W([MS_X, 0, 0]), x_dir: Rot([0, 1, 0]), y_dir: Rot([0, 0, 1]) };
  const x0 = MS_X - ML / 2, xm = ML / 2;
  for (const sg of [1, -1]) {
    const yc = sg * MS_Y, side = sg > 0 ? "R" : "L";
    let wb = -Infinity; for (let u = yc - 7; u <= yc + 7; u += 0.25) wb = Math.max(wb, bot(MS_X, u));
    const zm = bot(MS_X, yc) - MS_DROP, ztab = zm + MR + TAB, zpb = zm + MR + 0.5, zc = (ztab + zpb) / 2, vt = wb + 1.5;
    for (const nt of pf.notches) if (Math.abs(nt.c - yc) <= 7 + h + 0.5) check(vt < nt.m - 0.5, `Pylon trifft Schlitz bei y=${nt.c}`);
    for (let x = x0; x <= x0 + ML; x += 1) if (base(x, yc) > 0) check(zm + MR + TAB < bot(x, yc) - 1, `Lenkwaffe ${side} beruehrt Fluegel bei x=${x}`);
    const pylon = [[yc - 7, vt], [yc - 7, zpb], [yc - h, zpb], [yc - h, zc], [yc + h, zc], [yc + h, zpb], [yc + 7, zpb], [yc + 7, vt]];
    ext(pf.name, planeF, pylon, pf.name, `Pylon${side}`);
    const zr = zc - zm, tt = MR + TAB;
    const a = [[0, 0], [10, MR], [12, MR], [16, 9], [19, 9], [20, MR], [xm - 8, MR], [xm - 8, tt], [xm - h, tt], [xm - h, zr], [xm + h, zr], [xm + h, tt],
               [xm + 8, tt], [xm + 8, MR], [54, MR], [62, 10], [68, 10], [68, MR], [ML, MR], [ML, h], [xm, h], [xm, -h], [ML, -h], [ML, -MR],
               [68, -MR], [68, -10], [62, -10], [54, -MR], [20, -MR], [19, -9], [16, -9], [12, -MR], [10, -MR]];
    const b = [[10, h], [10, MR], [12, MR], [16, 9], [19, 9], [20, MR], [54, MR], [62, 10], [68, 10], [68, MR], [ML, MR], [ML, -MR],
               [68, -MR], [68, -10], [62, -10], [54, -MR], [20, -MR], [19, -9], [16, -9], [12, -MR], [10, -MR], [10, -h], [xm, -h], [xm, h]];
    const pa = { origin: W([x0, yc, zm]), x_dir: Rot([1, 0, 0]), y_dir: Rot([0, 0, 1]) };
    const pb = { origin: W([x0, yc, zm]), x_dir: Rot([1, 0, 0]), y_dir: Rot([0, 1, 0]) };
    ext(`LW_A_${side}`, pa, a);
    ext(`LW_B_${side}`, pb, b);
    parts.push({ name: `LW_A_${side}`, face: W([x0 + 30, yc + T / 2, zm + 2.5]), len: ML, hgt: 2 * 10 });
    parts.push({ name: `LW_B_${side}`, face: W([x0 + 45, yc + 2.5, zm + T / 2]), len: ML, hgt: 2 * 10 });
    for (const q of a) missileMinZ = Math.min(missileMinZ, W([x0 + q[0], yc, zm + q[1]])[2]);
    for (const q of b) missileMinZ = Math.min(missileMinZ, W([x0 + q[0], yc + q[1], zm])[2]);
  }
}

// Pruefen
const intf = cmd("inspect.interference", {});
check(intf.count === 0, `Ueberschneidungen: ${JSON.stringify(intf.interferences.slice(0, 5))}`);
const ex = expect({ bodies: n });
// Schwerpunkt gesamt inkl. Fuss
for (const c of [[...centroid(bar), area(bar)], [...centroid(tower), area(tower)]]) addCg(c[2], [c[0], 0, c[1]]);
xq.forEach(x => { const c = centroid(cross); addCg(area(cross), [x, c[0], c[1]]); });
const cgAll = cg.map(c => c / A);
const margin = Math.min(cgAll[0] - xa, xb - cgAll[0], BASE_W / 2 - Math.abs(cgAll[1]));
check(margin > 20, `Schwerpunkt zu nah am Rand der Standflaeche (${margin.toFixed(1)} mm)`);
if (OUT) for (const p of parts) cmd("file.export_face_dxf", { body: p.name, point: p.face, path: `${OUT}/${p.name}.dxf` });
({ bodies: n, crossings, leg_length: L, cg_jet: cgJet, cg_all: cgAll, footprint: [[xa, xb], [-BASE_W / 2, BASE_W / 2]],
   cg_margin: margin, missile_min_z: missileMinZ, bbox: ex.measured.bbox, exported: OUT ? parts.length : 0 })
