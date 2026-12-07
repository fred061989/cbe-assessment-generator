// Technical drawings worked out from numbers, for the Pre-Technical Studies designs:
//   dimensioning  a flat shape with dimension lines (Grade 8, 2.2)       {type:"dimensioning", shape:"l_shape", sizes:[80,60,30,25], system:"aligned", style:"chain"}
//   plain_scale   a plain scale, with an optional distance to read (Grade 8, 2.3)  {type:"plain_scale", ratio:"1:50", unit:"m", subUnit:"dm", mains:5, reading:3.4}
//   oblique       a block drawn in oblique projection (Grade 9, 2.1)    {type:"oblique", block:"stepped", kind:"cabinet"}
// Pure functions returning SVG text. All are black line drawings, the same in colour and black and white.

const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="13"';
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (v) => Math.round(v * 10) / 10;
const fmt = (v) => String(Math.round(v * 100) / 100);
const num = (v, d) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Number(v) : d);
const wrap = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
const T = (x, y, s, a = "middle", extra = "") => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;
// A size written over lines: a white edge keeps it readable where an extension line passes behind.
const halo = 'stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round"';
const L = (x1, y1, x2, y2, w = 1, extra = "") =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#000" stroke-width="${w}" ${extra}/>`;
const head = (x, y, ux, uy, s = 8) =>
  `<path d="M${r1(x)} ${r1(y)} L${r1(x - ux * s - uy * s * 0.35)} ${r1(y - uy * s + ux * s * 0.35)} L${r1(x - ux * s + uy * s * 0.35)} ${r1(y - uy * s - ux * s * 0.35)} Z" fill="#000"/>`;
const dimLine = (x1, y1, x2, y2) => {
  const m = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / m, uy = (y2 - y1) / m;
  return L(x1, y1, x2, y2, 0.9) + head(x2, y2, ux, uy) + head(x1, y1, -ux, -uy);
};
const poly = (pts) => "M" + pts.map((p) => p.map(r1).join(" ")).join(" L") + " Z";

// ---------- shapes (millimetres, y up) ----------
function shapePoints(f) {
  const z = Array.isArray(f.sizes) ? f.sizes.map((v) => Math.max(1, Math.min(2000, Number(v) || 0))) : [];
  const g = (i, d) => z[i] || d;
  switch (f.shape) {
    case "l_shape": { const [w, h, a, b] = [g(0, 80), g(1, 60), g(2, 30), g(3, 25)]; return [[0, 0], [w, 0], [w, Math.min(b, h)], [Math.min(a, w), Math.min(b, h)], [Math.min(a, w), h], [0, h]]; }
    case "stepped": { const [w, h] = [g(0, 90), g(1, 60)]; return [[0, 0], [w, 0], [w, h / 3], [(2 * w) / 3, h / 3], [(2 * w) / 3, (2 * h) / 3], [w / 3, (2 * h) / 3], [w / 3, h], [0, h]]; }
    case "t_shape": { const [w, h, st, fl] = [g(0, 80), g(1, 60), g(2, 30), g(3, 15)]; const a = (w - Math.min(st, w)) / 2; return [[a, 0], [w - a, 0], [w - a, h - fl], [w, h - fl], [w, h], [0, h], [0, h - fl], [a, h - fl]]; }
    case "u_shape": { const [w, h, sw, sd] = [g(0, 80), g(1, 50), g(2, 30), g(3, 25)]; const a = (w - Math.min(sw, w)) / 2, d = Math.min(sd, h); return [[0, 0], [w, 0], [w, h], [w - a, h], [w - a, h - d], [a, h - d], [a, h], [0, h]]; }
    default: {
      if (Array.isArray(f.points) && f.points.length >= 3) return f.points.slice(0, 16).map(([x, y]) => [Number(x) || 0, Number(y) || 0]);
      return [[0, 0], [g(0, 80), 0], [g(0, 80), g(1, 50)], [0, g(1, 50)]];
    }
  }
}

// ---------- dimensioning ----------
function dimensioning(f) {
  const pts = shapePoints(f);
  const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
  const P = pts.map(([x, y]) => [x - minX, y - minY]);
  const W = Math.max(...P.map((p) => p[0])) || 1, H = Math.max(...P.map((p) => p[1])) || 1;
  const s = Math.min(260 / W, 180 / H), ox = 30, oy = 24;
  const X = (x) => ox + x * s, Y = (y) => oy + (H - y) * s;
  let svg = `<path d="${poly(P.map(([x, y]) => [X(x), Y(y)]))}" fill="#fff" stroke="#000" stroke-width="2.6" stroke-linejoin="miter"/>`;
  const show = f.dims !== false, parallel = f.style === "parallel", uni = f.system === "unidirectional";
  const xs = [...new Set(P.map((p) => fmt(p[0])))].map(Number).sort((a, b) => a - b);
  const ys = [...new Set(P.map((p) => fmt(p[1])))].map(Number).sort((a, b) => a - b);
  const nH = show ? (parallel ? xs.length - 1 : 1) : 0, nV = show ? (parallel ? ys.length - 1 : 1) : 0;
  if (show) {
    const base = Y(0), right = X(W);
    // Horizontal sizes below the shape.
    for (const x of xs) { const low = Math.min(...P.filter((p) => Math.abs(p[0] - x) < 0.01).map((p) => p[1])); svg += L(X(x), Y(low) + 4, X(x), base + 18 + 22 * (nH - 1) + 6, 0.8); }
    const hd = parallel ? xs.slice(1).map((x, i) => [xs[0], x, base + 18 + 22 * i]) : xs.slice(1).map((x, i) => [xs[i], x, base + 18]);
    for (const [a, b, y] of hd) svg += dimLine(X(a), y, X(b), y) + T((X(a) + X(b)) / 2, y - 7, fmt(b - a), "middle", halo);
    // Vertical sizes to the right.
    for (const y of ys) { const far = Math.max(...P.filter((p) => Math.abs(p[1] - y) < 0.01).map((p) => p[0])); svg += L(X(far) + 4, Y(y), right + 18 + 22 * (nV - 1) + 6, Y(y), 0.8); }
    const vd = parallel ? ys.slice(1).map((y, i) => [ys[0], y, right + 18 + 22 * i]) : ys.slice(1).map((y, i) => [ys[i], y, right + 18]);
    for (const [a, b, x] of vd) {
      const my = (Y(a) + Y(b)) / 2, t = fmt(b - a);
      svg += dimLine(x, Y(a), x, Y(b));
      svg += uni ? `<rect x="${r1(x - 4 - t.length * 3.6)}" y="${r1(my - 8)}" width="${r1(8 + t.length * 7.2)}" height="16" fill="#fff"/>` + T(x, my, t)
        : T(x - 7, my, t, "middle", `${halo} transform="rotate(-90 ${r1(x - 7)} ${r1(my)})"`);
    }
  }
  const w = X(W) + (nV ? 18 + 22 * nV + 14 : 30), h = Y(0) + (nH ? 18 + 22 * (nH - 1) + 16 : 16) + (show ? 20 : 0);
  if (show) svg += T(ox, h - 10, "All dimensions in mm", "start", 'font-size="11" font-style="italic"');
  return wrap(Math.max(w, 200), h, svg);
}

// ---------- plain scale ----------
const UNIT_NAMES = { km: "KILOMETRES", m: "METRES", dm: "DECIMETRES", cm: "CENTIMETRES", mm: "MILLIMETRES" };
function plainScale(f) {
  const mains = Math.round(Math.max(2, Math.min(10, num(f.mains, 5)))), subs = Math.round(Math.max(2, Math.min(10, num(f.subs, 10))));
  const u = 440 / (mains + 1), x0 = 30, zero = x0 + u, y0 = 64, bh = 14;
  let s = `<rect x="${x0}" y="${y0}" width="${r1(u * (mains + 1))}" height="${bh}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
  for (let i = 0; i < mains; i++) if (i % 2 === 0) s += `<rect x="${r1(zero + i * u)}" y="${y0}" width="${r1(u)}" height="${bh / 2}" fill="#000"/>`;
  for (let k = 0; k < subs; k++) if (k % 2 === 0) s += `<rect x="${r1(zero - (k + 1) * (u / subs))}" y="${y0}" width="${r1(u / subs)}" height="${bh / 2}" fill="#000"/>`;
  for (let i = 0; i <= mains; i++) s += L(zero + i * u, y0 - 6, zero + i * u, y0 + bh, 1.2) + T(zero + i * u, y0 - 14, String(i));
  for (let k = 1; k <= subs; k++) s += L(zero - k * (u / subs), y0, zero - k * (u / subs), y0 + bh, 0.8);
  const subLabels = subs === 10 ? [5, 10] : [subs];
  for (const k of subLabels) s += T(zero - k * (u / subs), y0 - 14, String(k), "middle", 'font-size="11"');
  const unit = String(f.unit || "m").toLowerCase(), sub = String(f.subUnit || (unit === "m" ? "dm" : unit === "cm" ? "mm" : "")).toLowerCase();
  s += T(zero + (mains * u) / 2, y0 + bh + 14, UNIT_NAMES[unit] || unit.toUpperCase(), "middle", 'font-size="11"');
  if (sub) s += T(x0 + u / 2, y0 + bh + 14, UNIT_NAMES[sub] || sub.toUpperCase(), "middle", 'font-size="10"');
  const ratio = String(f.ratio || "").match(/^\s*1\s*:\s*(\d+(?:\.\d+)?)\s*$/);
  if (ratio) s += T(x0 + (u * (mains + 1)) / 2 - 12, y0 + bh + 38, `SCALE 1 : ${ratio[1]}`, "end", 'font-weight="bold"') + T(x0 + (u * (mains + 1)) / 2 + 12, y0 + bh + 38, `RF = 1/${ratio[1]}`, "start", 'font-weight="bold"');
  const r = num(f.reading, null);
  if (r != null && r > 0 && r <= mains + 1) {
    const whole = Math.min(mains, Math.floor(r + 1e-9)), frac = Math.round((r - whole) * subs) / subs;
    const xa = zero - frac * u, xb = zero + whole * u, y = 22;
    s += L(xa, y - 6, xa, y0 - 2, 0.8, 'stroke-dasharray="3 2"') + L(xb, y - 6, xb, y0 - 2, 0.8, 'stroke-dasharray="3 2"') + dimLine(xa, y, xb, y);
    s += `<rect x="${r1((xa + xb) / 2 - 16)}" y="${y - 9}" width="32" height="18" fill="#fff"/>` + T((xa + xb) / 2, y, f.showReading ? `${fmt(r)} ${unit}` : "?", "middle", 'font-weight="bold"');
  }
  return wrap(x0 * 2 + u * (mains + 1), ratio ? y0 + bh + 52 : y0 + bh + 26, s);
}

// ---------- oblique projection ----------
const BLOCKS = {
  plain: [[0, 0], [60, 0], [60, 40], [0, 40]],
  stepped: [[0, 0], [60, 0], [60, 20], [30, 20], [30, 40], [0, 40]],
  two_step: [[0, 0], [60, 0], [60, 15], [40, 15], [40, 30], [20, 30], [20, 45], [0, 45]],
  slot: [[0, 0], [60, 0], [60, 40], [42, 40], [42, 20], [18, 20], [18, 40], [0, 40]],
  vee: [[0, 0], [60, 0], [60, 40], [46, 40], [30, 18], [14, 40], [0, 40]],
  t_block: [[20, 0], [40, 0], [40, 28], [60, 28], [60, 40], [0, 40], [0, 28], [20, 28]],
};
function oblique(f) {
  let P = (BLOCKS[f.block] || BLOCKS.plain).map((p) => [...p]);
  const area = P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) P.reverse();
  const k = f.kind === "cavalier" ? 1 : 0.5, D = Math.max(10, Math.min(120, num(f.depth, 40))) * k;
  const c = Math.SQRT1_2, dx = D * c, dy = D * c; // receding lines go back at 45°
  const W = Math.max(...P.map((p) => p[0])), H = Math.max(...P.map((p) => p[1]));
  const s = Math.min(250 / (W + dx), 190 / (H + dy)), ox = 40, oy = 20 + dy * s;
  const S = ([x, y], back = 0) => [ox + (x + back * dx) * s, oy + (H - y - back * dy) * s];
  const faces = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], nx = q[1] - p[1], ny = -(q[0] - p[0]);
    if (nx * dx + ny * dy > 1e-6) faces.push({ d: (p[0] + q[0]) / 2 + (p[1] + q[1]) / 2, pts: [S(p), S(q), S(q, 1), S(p, 1)] });
  });
  faces.sort((a, b) => a.d - b.d);
  let svg = faces.map((fc) => `<path d="${poly(fc.pts)}" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`).join("");
  svg += `<path d="${poly(P.map((p) => S(p)))}" fill="#fff" stroke="#000" stroke-width="2.4" stroke-linejoin="round"/>`;
  const z = f.sizes || {};
  if (z.length) svg += T((S([0, 0])[0] + S([W, 0])[0]) / 2, S([0, 0])[1] + 16, z.length);
  if (z.height) svg += T(S([0, 0])[0] - 8, (S([0, 0])[1] + S([0, H])[1]) / 2, z.height, "end");
  if (z.depth) { const a = S([W, 0]), b = S([W, 0], 1); svg += T((a[0] + b[0]) / 2 + 10, (a[1] + b[1]) / 2 + 6, z.depth, "start"); }
  return wrap(ox + (W + dx) * s + 50, oy + H * s + 34, svg);
}

export const TECH_RENDERERS = { dimensioning, plain_scale: plainScale, oblique };
export const OBLIQUE_BLOCKS = Object.keys(BLOCKS);
