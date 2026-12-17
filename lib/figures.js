// Draws exam diagrams from data. The AI (or teacher) describes a diagram as a small JSON
// "figure" spec and this file turns it into a clean black-and-white SVG that photocopies well.
// Pictures of apparatus, tools, signs and circuits live in pictures.js.
// Pure functions, no DOM — used by the preview, the online test and the PDF/Word exporters.
// Every piece of text is escaped and every number coerced, so specs from the AI are safe to render.

export const FIGURE_TYPES = [
  "triangle", "polygon", "circle", "angles", "parallel_lines", "coordinate_grid", "number_line",
  "bar_chart", "line_graph", "pie_chart", "venn", "table", "cuboid", "cylinder", "cone", "prism",
  "picture", "circuit", "atom", "ray_diagram", "wave", "food_web", "dimensioning", "plain_scale", "oblique", "map", "clock", "fraction", "rhythm", "melody", "compass_rose", "sketch_map", "pyramid",
];

import { renderCircuit, renderPicture } from "./pictures";
import { SCIENCE_RENDERERS } from "./scienceDiagrams.js";
import { TECH_RENDERERS } from "./techDrawings.js";
import { MAP_RENDERERS } from "./maps.js";
import { SOCIAL_RENDERERS } from "./socialFigures.js";

const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="13"';

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const n = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const r1 = (v) => Math.round(v * 10) / 10;
const T = (x, y, s, a = "middle", extra = "") =>
  s === "" || s == null ? "" : `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;
const L = (x1, y1, x2, y2, extra = "") =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#000" ${extra.includes("stroke-width") ? "" : 'stroke-width="1.6" '}${extra}/>`;
const DASH = 'stroke-dasharray="5 4"';
const wrap = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
const unit = (x, y) => { const m = Math.hypot(x, y) || 1; return [x / m, y / m]; };
const arr = (v) => (Array.isArray(v) ? v : []);

// Maps maths coordinates (y up) into a box, keeping proportions.
function fit(points, w, h, pad) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min((w - 2 * pad) / (maxX - minX || 1), (h - 2 * pad) / (maxY - minY || 1));
  const ox = (w - (maxX - minX) * s) / 2, oy = (h - (maxY - minY) * s) / 2;
  return points.map(([x, y]) => [ox + (x - minX) * s, h - oy - (y - minY) * s]);
}

// ---------- shapes ----------
function polygonSvg(pts, o = {}) {
  const W = 420, H = 280;
  const P = fit(pts, W, H, 46);
  let body = `<polygon points="${P.map((p) => p.map(r1).join(",")).join(" ")}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  const labels = arr(o.labels), sides = arr(o.sideLabels), angles = arr(o.angleLabels), rights = arr(o.rightAngles).map(Number);
  // Point-in-polygon test, so labels go outside the shape even for L-shapes and other concave figures.
  const inside = (x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  P.forEach((v, i) => {
    const prev = P[(i - 1 + P.length) % P.length], next = P[(i + 1) % P.length];
    const u1 = unit(prev[0] - v[0], prev[1] - v[1]), u2 = unit(next[0] - v[0], next[1] - v[1]);
    let [bx, by] = unit(u1[0] + u2[0], u1[1] + u2[1]);
    if (Math.hypot(u1[0] + u2[0], u1[1] + u2[1]) < 1e-6) [bx, by] = [-u1[1], u1[0]];
    if (!inside(v[0] + bx * 3, v[1] + by * 3)) { bx = -bx; by = -by; } // (bx,by) now points into the shape
    const convex = u1[0] * u2[1] - u1[1] * u2[0];
    body += T(v[0] - bx * 15, v[1] - by * 15, labels[i] ?? "", "middle", 'font-weight="bold"');
    if (rights.includes(i)) {
      const a = [v[0] + u1[0] * 12, v[1] + u1[1] * 12], b = [v[0] + u2[0] * 12, v[1] + u2[1] * 12];
      body += `<path d="M${r1(a[0])},${r1(a[1])} L${r1(a[0] + u2[0] * 12)},${r1(a[1] + u2[1] * 12)} L${r1(b[0])},${r1(b[1])}" fill="none" stroke="#000" stroke-width="1.2"/>`;
    } else if (angles[i]) {
      const R = 20, a = [v[0] + u1[0] * R, v[1] + u1[1] * R], b = [v[0] + u2[0] * R, v[1] + u2[1] * R];
      const reflex = !inside(v[0] + (u1[0] + u2[0]) * 2, v[1] + (u1[1] + u2[1]) * 2);
      body += `<path d="M${r1(a[0])},${r1(a[1])} A${R},${R} 0 ${reflex ? 1 : 0} ${(convex > 0) !== reflex ? 1 : 0} ${r1(b[0])},${r1(b[1])}" fill="none" stroke="#000" stroke-width="1.1"/>`;
      body += T(v[0] + bx * 34, v[1] + by * 34, angles[i]);
    }
    if (sides[i]) {
      const mx = (v[0] + next[0]) / 2, my = (v[1] + next[1]) / 2;
      let [nx, ny] = unit(-(next[1] - v[1]), next[0] - v[0]);
      if (inside(mx + nx * 3, my + ny * 3)) { nx = -nx; ny = -ny; }
      body += T(mx + nx * 16, my + ny * 13, sides[i]);
    }
  });
  return wrap(W, H, body);
}

function triangle(f) {
  const len = f.lengths || {};
  const c = n(len.AB), b = n(len.CA ?? len.AC), a = n(len.BC);
  let pts;
  if (a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a) {
    const x = (b * b + c * c - a * a) / (2 * c);
    pts = [[0, 0], [c, 0], [x, Math.sqrt(Math.max(0, b * b - x * x))]];
  } else if (f.rightAngle === "A") pts = [[0, 0], [4, 0], [0, 3]];
  else if (f.rightAngle === "B") pts = [[0, 3], [0, 0], [4, 0]];
  else if (f.rightAngle === "C") pts = [[0, 3], [4, 0], [0, 0]];
  else pts = [[0, 0], [6, 0], [2.2, 4]];
  const names = arr(f.labels).length === 3 ? f.labels : ["A", "B", "C"];
  const sl = f.sideLabels || {}, al = f.angleLabels || {};
  const idx = { A: 0, B: 1, C: 2 };
  return polygonSvg(pts, {
    labels: names,
    sideLabels: [sl.AB, sl.BC, sl.CA ?? sl.AC],
    angleLabels: [al.A, al.B, al.C],
    rightAngles: f.rightAngle && idx[f.rightAngle] !== undefined ? [idx[f.rightAngle]] : [],
  });
}

function polygon(f) {
  const pts = arr(f.points).map((p) => [n(p?.[0]), n(p?.[1])]);
  if (pts.length < 3) return null;
  return polygonSvg(pts, { labels: f.labels, sideLabels: f.sideLabels, angleLabels: f.angleLabels, rightAngles: f.rightAngles });
}

function circle(f) {
  const W = 300, H = 260, cx = 150, cy = 130, R = 95;
  let b = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="1.8"/><circle cx="${cx}" cy="${cy}" r="2.5"/>`;
  b += T(cx - 4, cy + 14, f.centerLabel ?? "O", "end", 'font-weight="bold"');
  if (f.sectorAngle) {
    const t = (n(f.sectorAngle, 90) * Math.PI) / 180;
    const ex = cx + R * Math.cos(t), ey = cy - R * Math.sin(t);
    b += `<path d="M${cx},${cy} L${cx + R},${cy} A${R},${R} 0 ${t > Math.PI ? 1 : 0} 0 ${r1(ex)},${r1(ey)} Z" fill="#e6e6e6" stroke="#000" stroke-width="1.6"/>`;
    b += `<path d="M${cx + 22},${cy} A22,22 0 ${t > Math.PI ? 1 : 0} 0 ${r1(cx + 22 * Math.cos(t))},${r1(cy - 22 * Math.sin(t))}" fill="none" stroke="#000"/>`;
    b += T(cx + 40 * Math.cos(t / 2), cy - 40 * Math.sin(t / 2), f.sectorLabel ?? `${f.sectorAngle}°`);
  } else if (f.diameter) {
    b += L(cx - R, cy, cx + R, cy) + T(cx, cy - 12, f.diameterLabel ?? f.radiusLabel ?? "");
  } else {
    b += L(cx, cy, cx + R, cy) + T(cx + R / 2, cy - 12, f.radiusLabel ?? "r");
  }
  return wrap(W, H, b);
}

function angles(f) {
  const W = 360, H = 240, cx = 180, cy = f.straightLine === false ? 130 : 170, R = 140;
  const rays = arr(f.rays).map((v) => n(v)).sort((a, b) => a - b);
  if (rays.length < 2) return null;
  const labels = arr(f.labels), pl = arr(f.pointLabels);
  const pt = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
  let b = "";
  rays.forEach((d, i) => {
    const [x, y] = pt(d, R);
    b += L(cx, cy, x, y);
    if (pl[i]) { const [lx, ly] = pt(d, R + 14); b += T(lx, ly, pl[i], "middle", 'font-weight="bold"'); }
  });
  const pairs = labels.length >= rays.length ? rays.length : rays.length - 1;
  for (let i = 0; i < pairs; i++) {
    const a1 = rays[i], a2 = i + 1 < rays.length ? rays[i + 1] : rays[0] + 360;
    if (!labels[i]) continue;
    const r = 26 + (i % 2) * 8;
    const [sx, sy] = pt(a1, r), [ex, ey] = pt(a2, r);
    if (Math.abs(a2 - a1 - 90) < 0.01 && f.markRight !== false) {
      const [ux, uy] = pt(a1, 12), [vx, vy] = pt(a2, 12);
      b += `<path d="M${r1(ux)},${r1(uy)} L${r1(ux + vx - cx)},${r1(uy + vy - cy)} L${r1(vx)},${r1(vy)}" fill="none" stroke="#000"/>`;
    } else {
      b += `<path d="M${r1(sx)},${r1(sy)} A${r},${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${r1(ex)},${r1(ey)}" fill="none" stroke="#000" stroke-width="1.1"/>`;
    }
    const [lx, ly] = pt((a1 + a2) / 2, r + 20);
    b += T(lx, ly, labels[i]);
  }
  b += `<circle cx="${cx}" cy="${cy}" r="2.5"/>` + T(cx, cy + 15, f.centerLabel ?? "", "middle", 'font-weight="bold"');
  return wrap(W, H, b);
}

function parallelLines(f) {
  const W = 400, H = 260, y1 = 80, y2 = 180, th = (Math.min(170, Math.max(10, n(f.angle, 60))) * Math.PI) / 180;
  const d = [Math.cos(th), -Math.sin(th)];
  const P = [230, y1], k = (y2 - y1) / Math.sin(th), Q = [P[0] - d[0] * k, y2];
  let b = L(30, y1, 370, y1) + L(30, y2, 370, y2) + L(P[0] + d[0] * 70, P[1] + d[1] * 70, Q[0] - d[0] * 70, Q[1] - d[1] * 70);
  // arrow marks showing the lines are parallel
  [y1, y2].forEach((y) => (b += `<path d="M335,${y - 5} L343,${y} L335,${y + 5}" fill="none" stroke="#000" stroke-width="1.4"/>`));
  const labels = f.labels || {};
  const deg = (th * 180) / Math.PI;
  const mids = [deg / 2, (deg + 180) / 2, 180 + deg / 2, (180 + deg + 360) / 2];
  [P, Q].forEach((c, j) => {
    mids.forEach((m, i) => {
      const lab = labels[String(j * 4 + i + 1)];
      if (!lab) return;
      const t = (m * Math.PI) / 180;
      b += T(c[0] + 26 * Math.cos(t), c[1] - 22 * Math.sin(t), lab);
    });
  });
  if (f.lineLabels) {
    b += T(20, y1, f.lineLabels[0] ?? "", "end") + T(20, y2, f.lineLabels[1] ?? "", "end");
  }
  return wrap(W, H, b);
}

// ---------- graphs ----------
function niceStep(range, target = 8) {
  const raw = range / target, p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => range / s <= target) || p * 10;
}

function coordinateGrid(f) {
  const xMin = n(f.xMin, -5), xMax = n(f.xMax, 5), yMin = n(f.yMin, -5), yMax = n(f.yMax, 5);
  if (xMax <= xMin || yMax <= yMin || xMax - xMin > 60 || yMax - yMin > 60) return null;
  const cell = Math.min(340 / (xMax - xMin), 340 / (yMax - yMin), 34);
  const pad = 30, xl = String(f.xLabel ?? "x").length * 7 + 16, W = (xMax - xMin) * cell + 2 * pad + xl, H = (yMax - yMin) * cell + 2 * pad;
  const X = (x) => pad + (x - xMin) * cell, Y = (y) => H - pad - (y - yMin) * cell;
  const step = n(f.labelStep, niceStep(Math.max(xMax - xMin, yMax - yMin), 12));
  let b = "";
  for (let x = Math.ceil(xMin); x <= xMax; x++) b += `<line x1="${X(x)}" y1="${Y(yMin)}" x2="${X(x)}" y2="${Y(yMax)}" stroke="#bbb" stroke-width="0.7"/>`;
  for (let y = Math.ceil(yMin); y <= yMax; y++) b += `<line x1="${X(xMin)}" y1="${Y(y)}" x2="${X(xMax)}" y2="${Y(y)}" stroke="#bbb" stroke-width="0.7"/>`;
  const ax = Math.min(Math.max(0, yMin), yMax), ay = Math.min(Math.max(0, xMin), xMax);
  b += L(X(xMin), Y(ax), X(xMax), Y(ax)) + L(X(ay), Y(yMin), X(ay), Y(yMax));
  b += T(X(xMax) + 8, Y(ax), f.xLabel ?? "x", "start", 'font-style="italic"') + T(X(ay) + 6, Y(yMax) - 12, f.yLabel ?? "y", "start", 'font-style="italic"');
  for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) if (x !== 0 || ax !== 0) b += T(X(x), Y(ax) + 12, r1(x), "middle", 'font-size="10"');
  for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) if (y !== 0) b += T(X(ay) - 6, Y(y), r1(y), "end", 'font-size="10"');
  if (ax === 0 && ay === 0) b += T(X(0) - 6, Y(0) + 11, "0", "end", 'font-size="10"');
  b += `<clipPath id="gclip"><rect x="${X(xMin)}" y="${Y(yMax)}" width="${X(xMax) - X(xMin)}" height="${Y(yMin) - Y(yMax)}"/></clipPath><g clip-path="url(#gclip)">`;
  arr(f.lines).forEach((ln) => {
    const m = n(ln.m), c = n(ln.c);
    b += L(X(xMin), Y(m * xMin + c), X(xMax), Y(m * xMax + c), 'stroke-width="1.8"');
  });
  arr(f.polygons).forEach((pg) => {
    const pts = arr(pg.points || pg).map((p) => `${r1(X(n(p?.[0])))},${r1(Y(n(p?.[1])))}`).join(" ");
    b += `<polygon points="${pts}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  });
  arr(f.segments).forEach((s) => (b += L(X(n(s[0])), Y(n(s[1])), X(n(s[2])), Y(n(s[3])), 'stroke-width="1.8"')));
  b += "</g>";
  arr(f.lines).forEach((ln) => {
    if (!ln.label) return;
    const x = xMax - (xMax - xMin) * 0.15, y = n(ln.m) * x + n(ln.c);
    if (y >= yMin && y <= yMax) b += T(X(x) + 4, Y(y) - 10, ln.label, "start", 'font-style="italic"');
  });
  arr(f.points).forEach((p) => {
    b += `<circle cx="${r1(X(n(p.x)))}" cy="${r1(Y(n(p.y)))}" r="3.2"/>` + T(X(n(p.x)) + 6, Y(n(p.y)) - 9, p.label ?? "", "start", 'font-weight="bold"');
  });
  return wrap(W, H, b);
}

function numberLine(f) {
  const min = n(f.min, 0), max = n(f.max, 10);
  if (max <= min) return null;
  const step = n(f.step, niceStep(max - min, 10)), W = 460, H = 120, pad = 30;
  const X = (v) => pad + ((v - min) / (max - min)) * (W - 2 * pad), y = 80;
  let b = L(pad - 18, y, W - pad + 18, y) + `<path d="M${pad - 18},${y} l8,-5 v10 z M${W - pad + 18},${y} l-8,-5 v10 z"/>`;
  for (let v = min; v <= max + 1e-9; v += step) b += L(X(v), y - 6, X(v), y + 6) + T(X(v), y + 18, f.hideNumbers ? "" : r1(v), "middle", 'font-size="12"');
  arr(f.jumps).forEach((j) => {
    const a = X(n(j.from)), c = X(n(j.to)), mid = (a + c) / 2, hgt = Math.min(40, Math.abs(c - a) / 2 + 10);
    b += `<path d="M${r1(a)},${y - 4} Q${r1(mid)},${r1(y - 4 - hgt * 1.6)} ${r1(c)},${y - 4}" fill="none" stroke="#000" stroke-width="1.3"/>` + T(mid, y - 6 - hgt * 0.95, j.label ?? "", "middle", 'font-size="12"');
  });
  arr(f.marks).forEach((m) => {
    b += `<circle cx="${r1(X(n(m.value)))}" cy="${y}" r="4.5" fill="${m.open ? "#fff" : "#000"}" stroke="#000" stroke-width="1.5"/>` + (m.label ? T(X(n(m.value)), y - 16, m.label, "middle", 'font-weight="bold"') : "");
  });
  return wrap(W, H, b);
}

function axesChart(f, kind) {
  const cats = arr(f.categories).map(String), vals = arr(f.values).map((v) => n(v));
  if (!cats.length || cats.length !== vals.length) return null;
  const W = 460, H = 300, l = 56, r = 20, t = f.title ? 34 : 16, bt = 56;
  const maxV = Math.max(...vals, 0) || 1, step = n(f.yStep, niceStep(maxV, 6)), top = Math.ceil(maxV / step) * step;
  const X0 = l, X1 = W - r, Y0 = H - bt, Y1 = t, Y = (v) => Y0 - (v / top) * (Y0 - Y1);
  let b = f.title ? T(W / 2, 16, f.title, "middle", 'font-weight="bold"') : "";
  for (let v = 0; v <= top + 1e-9; v += step) b += `<line x1="${X0}" y1="${r1(Y(v))}" x2="${X1}" y2="${r1(Y(v))}" stroke="#ccc" stroke-width="0.7"/>` + T(X0 - 6, Y(v), r1(v), "end", 'font-size="11"');
  b += L(X0, Y0, X1, Y0) + L(X0, Y0, X0, Y1);
  const slot = (X1 - X0) / cats.length;
  const pts = [];
  cats.forEach((c, i) => {
    const cx = X0 + slot * (i + 0.5);
    if (kind === "bar") b += `<rect x="${r1(cx - slot * 0.3)}" y="${r1(Y(vals[i]))}" width="${r1(slot * 0.6)}" height="${r1(Y0 - Y(vals[i]))}" fill="#d9d9d9" stroke="#000" stroke-width="1.2"/>`;
    pts.push([cx, Y(vals[i])]);
    b += T(cx, Y0 + 14, c.length > 12 ? c.slice(0, 11) + "…" : c, "middle", 'font-size="11"');
  });
  if (kind === "line") {
    b += `<polyline points="${pts.map((p) => p.map(r1).join(",")).join(" ")}" fill="none" stroke="#000" stroke-width="1.8"/>`;
    pts.forEach((p) => (b += `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="3.2"/>`));
  }
  b += T((X0 + X1) / 2, H - 14, f.xLabel ?? "", "middle", 'font-weight="bold"');
  b += T(14, (Y0 + Y1) / 2, f.yLabel ?? "", "middle", `font-weight="bold" transform="rotate(-90 14 ${r1((Y0 + Y1) / 2)})"`);
  return wrap(W, H, b);
}

function pieChart(f) {
  const labels = arr(f.labels).map(String), vals = arr(f.values).map((v) => Math.max(0, n(v)));
  const total = vals.reduce((s, v) => s + v, 0);
  if (!labels.length || labels.length !== vals.length || !total) return null;
  const W = 420, H = f.title ? 290 : 270, cx = 210, cy = f.title ? 155 : 135, R = 105;
  let b = f.title ? T(W / 2, 16, f.title, "middle", 'font-weight="bold"') : "", a = 90;
  vals.forEach((v, i) => {
    const sweep = (v / total) * 360, a2 = a - sweep;
    const p = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
    const [x1, y1] = p(a, R), [x2, y2] = p(a2, R);
    b += sweep >= 359.99
      ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#000" stroke-width="1.6"/>`
      : `<path d="M${cx},${cy} L${r1(x1)},${r1(y1)} A${R},${R} 0 ${sweep > 180 ? 1 : 0} 1 ${r1(x2)},${r1(y2)} Z" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
    const mid = a - sweep / 2, [lx, ly] = p(mid, sweep < 30 ? R + 22 : R * 0.6);
    const extra = f.show === "angles" ? `${r1(sweep)}°` : f.show === "percent" ? `${r1((v / total) * 100)}%` : "";
    const anchor = sweep < 30 ? (lx > cx ? "start" : "end") : "middle";
    b += T(lx, extra ? ly - 7 : ly, labels[i], anchor, 'font-size="12"') + (extra ? T(lx, ly + 8, extra, anchor, 'font-size="12"') : "");
    a = a2;
  });
  return wrap(W, H, b);
}

function venn(f) {
  const sets = arr(f.sets).slice(0, 3).map(String);
  if (sets.length < 2) return null;
  const reg = f.regions || {};
  const W = 420, H = sets.length === 3 ? 320 : 250;
  let b = `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="#000" stroke-width="1.6"/>` + T(26, 28, f.universal ?? "ξ", "middle", 'font-weight="bold"');
  const C = sets.length === 2 ? [[160, 128], [260, 128]] : [[170, 125], [250, 125], [210, 195]], R = sets.length === 2 ? 85 : 78;
  C.forEach(([x, y], i) => {
    b += `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#000" stroke-width="1.6"/>`;
    const lp = sets.length === 2 ? [x + (i ? 50 : -50), y - R + 4] : [[x - 60, y - 66], [x + 60, y - 66], [x, y + R + 12]][i];
    b += T(lp[0], lp[1], sets[i], "middle", 'font-weight="bold"');
  });
  const pos = sets.length === 2
    ? { A: [125, 128], B: [295, 128], AB: [210, 128], outside: [370, 222] }
    : { A: [140, 105], B: [280, 105], C: [210, 235], AB: [210, 92], AC: [168, 175], BC: [252, 175], ABC: [210, 148], outside: [380, 295] };
  Object.entries(pos).forEach(([k, [x, y]]) => (b += T(x, y, reg[k] ?? "")));
  return wrap(W, H, b);
}

function table(f) {
  const head = arr(f.headers).map(String);
  let raw = arr(f.rows);
  // Rows given as one flat list ("Monday", "12", "Tuesday", "0", …) are cut into rows as wide as the headers
  // (a Grade 5 rainfall table printed empty, Dec 2026).
  if (raw.length && raw.every((r) => !Array.isArray(r)) && head.length > 1) raw = Array.from({ length: Math.ceil(raw.length / head.length) }, (_, i) => raw.slice(i * head.length, (i + 1) * head.length));
  const rows = raw.map((r) => arr(r).map(String));
  if (!head.length && !rows.length) return null;
  const cols = Math.max(head.length, ...rows.map((r) => r.length));
  const CH = 7.4, MAXW = 170;
  const widths = Array.from({ length: cols }, (_, i) => Math.min(MAXW, Math.max(44, ...[head[i] || "", ...rows.map((r) => r[i] || "")].map((s) => s.length * CH + 18))));
  // Long words in a cell go onto more lines, so nothing runs into the next column.
  const lines = (s, w) => {
    const out = [""];
    for (const word of String(s).split(/\s+/).filter(Boolean)) {
      const t = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (out.at(-1) && t.length * CH + 18 > w) out.push(word); else out[out.length - 1] = t;
    }
    return out;
  };
  const LH = 16;
  const all = [...(head.length ? [{ cells: head, bold: true }] : []), ...rows.map((r) => ({ cells: r, bold: false }))].map((r) => {
    const wrapped = widths.map((w, i) => lines(r.cells[i] ?? "", w));
    return { ...r, wrapped, h: Math.max(28, Math.max(...wrapped.map((l) => l.length)) * LH + 12) };
  });
  const W = widths.reduce((t, w) => t + w, 0) + 4, H = all.reduce((t, r) => t + r.h, 0) + 4;
  let b = "", y = 2;
  for (const { wrapped, bold, h } of all) {
    let x = 2;
    widths.forEach((w, i) => {
      b += `<rect x="${r1(x)}" y="${y}" width="${r1(w)}" height="${h}" fill="${bold ? "#eee" : "#fff"}" stroke="#000" stroke-width="1"/>`;
      const ls = wrapped[i];
      ls.forEach((l, k) => { b += T(x + w / 2, y + h / 2 + (k - (ls.length - 1) / 2) * LH, l, "middle", bold ? 'font-weight="bold"' : ""); });
      x += w;
    });
    y += h;
  }
  return wrap(W, H, b);
}

// ---------- solids ----------
function cuboid(f) {
  const W = 360, H = 250, x = 50, y = 90, w = 200, h = 120, dx = 70, dy = -50;
  let b = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${x},${y} l${dx},${dy} h${w} v${h} l${-dx},${-dy} M${x + w},${y} l${dx},${dy}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${x},${y + h} l${dx},${dy} h${w} M${x + dx},${y + dy} v${h}" fill="none" stroke="#000" stroke-width="1.2" ${DASH}/>`;
  b += T(x + w / 2, y + h + 16, f.lengthLabel ?? "") + T(x + w + dx / 2 + 14, y + h + dy / 2 + 6, f.widthLabel ?? "", "start") + T(x - 10, y + h / 2, f.heightLabel ?? "", "end");
  return wrap(W, H, b);
}

function cylinder(f) {
  const W = 300, H = 280, cx = 150, top = 55, bot = 220, rx = 80, ry = 22;
  let b = `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += L(cx - rx, top, cx - rx, bot) + L(cx + rx, top, cx + rx, bot);
  b += `<path d="M${cx - rx},${bot} A${rx},${ry} 0 0 0 ${cx + rx},${bot}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${cx - rx},${bot} A${rx},${ry} 0 0 1 ${cx + rx},${bot}" fill="none" stroke="#000" stroke-width="1.2" ${DASH}/>`;
  b += L(cx, top, cx + rx, top, 'stroke-width="1.2"') + `<circle cx="${cx}" cy="${top}" r="2.2"/>` + T(cx + rx / 2, top - 10, f.radiusLabel ?? "r");
  b += T(cx + rx + 10, (top + bot) / 2, f.heightLabel ?? "h", "start");
  return wrap(W, H, b);
}

function cone(f) {
  const W = 300, H = 280, cx = 150, apex = 30, base = 215, rx = 85, ry = 22;
  let b = L(cx, apex, cx - rx, base) + L(cx, apex, cx + rx, base);
  b += `<path d="M${cx - rx},${base} A${rx},${ry} 0 0 0 ${cx + rx},${base}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${cx - rx},${base} A${rx},${ry} 0 0 1 ${cx + rx},${base}" fill="none" stroke="#000" stroke-width="1.2" ${DASH}/>`;
  b += L(cx, apex, cx, base, `stroke-width="1.2" ${DASH}`) + L(cx, base, cx + rx, base, 'stroke-width="1.2"');
  b += `<path d="M${cx},${base - 10} h10 v10" fill="none" stroke="#000"/>`;
  b += T(cx + rx / 2, base + 12, f.radiusLabel ?? "r") + T(cx + 5, (apex + base) / 2 + 20, f.heightLabel ?? "", "start", 'font-size="12"') + T(cx + rx / 2 + 12, (apex + base) / 2 - 18, f.slantLabel ?? "", "start");
  return wrap(W, H, b);
}

// "right": true draws a right-angled cross-section: the right angle at the front left corner, the height up that edge.
function prism(f) {
  const W = 380, H = 240, A = [60, 200], B = [180, 200], C = f.right ? [60, 90] : [100, 90], dx = 150, dy = -40;
  const s = (p) => `${p[0]},${p[1]}`, m = (p) => [p[0] + dx, p[1] + dy];
  let b = `<polygon points="${s(A)} ${s(B)} ${s(C)}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${s(B)} L${s(m(B))} L${s(m(C))} L${s(C)} M${s(m(C))}" fill="none" stroke="#000" stroke-width="1.8"/>`;
  b += `<path d="M${s(A)} L${s(m(A))} L${s(m(B))} M${s(m(A))} L${s(m(C))}" fill="none" stroke="#000" stroke-width="1.2" ${DASH}/>`;
  b += T((A[0] + B[0]) / 2, A[1] + 15, f.baseLabel ?? "");
  b += T((B[0] + m(B)[0]) / 2 + 12, (B[1] + m(B)[1]) / 2 + 10, f.lengthLabel ?? "", "start");
  if (f.right) {
    // The height is the upright edge itself, with the right-angle mark at its foot.
    b += `<path d="M${A[0]},${A[1] - 10} h10 v10" fill="none" stroke="#000"/>` + T(A[0] - 6, (A[1] + C[1]) / 2, f.heightLabel ?? "", "end");
  } else if (f.heightLabel) {
    // The height is the dashed line inside the triangle, labelled beside that line (not beside the sloping edge).
    b += L(C[0], C[1], C[0], A[1], `stroke-width="1" ${DASH}`) + `<path d="M${C[0]},${A[1] - 8} h8 v8" fill="none" stroke="#000" stroke-width="0.8"/>`;
    b += T(C[0] + 5, (A[1] + C[1]) / 2 + 10, f.heightLabel, "start", 'font-size="12"');
  }
  return wrap(W, H, b);
}

// One clock face: numbers 1 to 12, minute marks and two hands worked out from the time,
// so the picture always shows exactly the time in the spec. "blank": true leaves the hands off.
function clockFace(cx, cy, R, c) {
  let b = `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R)}" fill="#fff" stroke="#000" stroke-width="3"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, big = i % 5 === 0, r0 = R - (big ? 9 : 5);
    b += L(cx + Math.sin(a) * r0, cy - Math.cos(a) * r0, cx + Math.sin(a) * (R - 2), cy - Math.cos(a) * (R - 2), `stroke-width="${big ? 2.2 : 1}"`);
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h * 30 * Math.PI) / 180, rr = R - 19;
    b += T(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr + 1, h, "middle", `font-size="${Math.round(R / 5)}" font-weight="bold"`);
  }
  if (!c.blank) {
    const m = ((Math.round(n(c.minute, 0)) % 60) + 60) % 60, hr = ((n(c.hour, 12) % 12) + 12) % 12;
    const ha = ((hr + m / 60) * 30 * Math.PI) / 180, ma = (m * 6 * Math.PI) / 180;
    b += L(cx, cy, cx + Math.sin(ha) * R * 0.42, cy - Math.cos(ha) * R * 0.42, 'stroke-width="6" stroke-linecap="round"');
    b += L(cx, cy, cx + Math.sin(ma) * (R - 30), cy - Math.cos(ma) * (R - 30), 'stroke-width="3" stroke-linecap="round"');
  }
  return b + `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R / 18 + 1)}"/>`;
}

// {"type":"clock","hour":3,"minute":30} or {"type":"clock","clocks":[{"hour":2,"minute":0,"label":"A"},…]} (up to 4).
function clock(f) {
  const list = arr(f.clocks).length ? arr(f.clocks).slice(0, 4) : [f];
  // Two clocks to a row at most, so each stays big enough for young children to read.
  const R = list.length === 1 ? 95 : 70, cell = 2 * R + 30, lab = list.some((c) => c.label) ? 26 : 0;
  const per = Math.min(list.length, 2), rowH = 2 * R + 24 + lab;
  const W = cell * per, H = rowH * Math.ceil(list.length / per);
  let b = "";
  list.forEach((c, i) => {
    const row = Math.floor(i / per), inRow = Math.min(per, list.length - row * per);
    const x = (W - cell * inRow) / 2 + cell * (i % per) + cell / 2, y = row * rowH;
    b += clockFace(x, y + R + 12, R, c);
    if (c.label) b += T(x, y + 2 * R + 24 + lab / 2, c.label, "middle", 'font-weight="bold" font-size="15"');
  });
  return wrap(W, H, b);
}

// One shape cut into parts with some parts shaded. Equal parts unless "unequal": true
// (for "Which shape is NOT cut into halves?"). The shading is drawn from the numbers, so it matches the answer.
const SHADE = 'fill="#a6a6a6"';
function fractionShape(cx, cy, S, c) {
  const kind = ["circle", "rectangle", "square", "triangle"].includes(c.shape) ? c.shape : "rectangle";
  const parts = Math.max(1, Math.min(8, Math.round(n(c.parts, 2)))), shaded = Math.max(0, Math.min(parts, Math.round(n(c.shaded, 0))));
  const uneq = !!c.unequal, out = 'fill="none" stroke="#000" stroke-width="2.6"', cut = 'stroke-width="2"';
  let b = "";
  if (kind === "circle") {
    const R = S / 2;
    if (uneq) {
      // One cut away from the centre: two parts that are not the same size.
      const x = cx + R * 0.4, h = Math.sqrt(R * R - (R * 0.4) ** 2);
      if (shaded) b += `<path d="M${r1(x)},${r1(cy - h)} A${r1(R)},${r1(R)} 0 0 1 ${r1(x)},${r1(cy + h)} Z" ${SHADE}/>`;
      b += L(x, cy - h, x, cy + h, cut);
    } else {
      for (let i = 0; i < parts; i++) {
        const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
        const p = (a) => `${r1(cx + R * Math.cos(a))},${r1(cy + R * Math.sin(a))}`;
        if (i < shaded) b += parts === 1 ? `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R)}" ${SHADE}/>` : `<path d="M${r1(cx)},${r1(cy)} L${p(a0)} A${r1(R)},${r1(R)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z" ${SHADE}/>`;
        if (parts > 1) b += L(cx, cy, cx + R * Math.cos(a0), cy + R * Math.sin(a0), cut);
      }
    }
    return b + `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R)}" ${out}/>`;
  }
  if (kind === "triangle") {
    // Cut from the top corner to the base: equal parts share the base equally.
    const top = [cx, cy - S / 2], bl = [cx - S / 2, cy + S / 2], w = S;
    const xs = uneq ? [0, 0.3, 1] : Array.from({ length: parts + 1 }, (_, i) => i / parts);
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = bl[0] + xs[i] * w, x1 = bl[0] + xs[i + 1] * w;
      if (i < shaded) b += `<path d="M${r1(top[0])},${r1(top[1])} L${r1(x0)},${r1(bl[1])} L${r1(x1)},${r1(bl[1])} Z" ${SHADE}/>`;
      if (i > 0) b += L(top[0], top[1], x0, bl[1], cut);
    }
    return b + `<path d="M${r1(top[0])},${r1(top[1])} L${r1(bl[0])},${r1(bl[1])} L${r1(bl[0] + w)},${r1(bl[1])} Z" ${out}/>`;
  }
  const w = kind === "square" ? S : S * 1.3, h = kind === "square" ? S : S * 0.75, x0 = cx - w / 2, y0 = cy - h / 2;
  // A square in 4 is cut into a 2 by 2 grid; otherwise the shape is cut into upright strips.
  const cells = [];
  if (!uneq && kind === "square" && parts === 4) for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) cells.push([x0 + (i * w) / 2, y0 + (j * h) / 2, w / 2, h / 2]);
  else {
    const xs = uneq ? [0, 0.3, 1] : Array.from({ length: parts + 1 }, (_, i) => i / parts);
    for (let i = 0; i < xs.length - 1; i++) cells.push([x0 + xs[i] * w, y0, (xs[i + 1] - xs[i]) * w, h]);
  }
  cells.forEach(([x, y, cw, ch], i) => {
    if (i < shaded) b += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(cw)}" height="${r1(ch)}" ${SHADE}/>`;
    b += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(cw)}" height="${r1(ch)}" fill="none" stroke="#000" ${cut}/>`;
  });
  return b + `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" ${out}/>`;
}

// {"type":"fraction","shape":"circle","parts":4,"shaded":1} or {"type":"fraction","shapes":[{…,"label":"A"},…]} (up to 4, two to a row).
function fraction(f) {
  const list = arr(f.shapes).length ? arr(f.shapes).slice(0, 4) : [f];
  const S = list.length === 1 ? 150 : 120, cell = S * 1.3 + 40, lab = list.some((c) => c.label) ? 26 : 0;
  const per = Math.min(list.length, 2), rowH = S + 30 + lab;
  const W = cell * per, H = rowH * Math.ceil(list.length / per);
  let b = "";
  list.forEach((c, i) => {
    const row = Math.floor(i / per), inRow = Math.min(per, list.length - row * per);
    const x = (W - cell * inRow) / 2 + cell * (i % per) + cell / 2, y = row * rowH;
    b += fractionShape(x, y + S / 2 + 15, S, c);
    if (c.label) b += T(x, y + S + 30 + lab / 2, c.label, "middle", 'font-weight="bold" font-size="15"');
  });
  return wrap(W, H, b);
}

// Rhythm in bars: a time signature, notes and rests in bars, bar lines and a double bar at the end.
// The app adds up the beats of every bar and refuses to draw a bar that does not match the
// time signature, so a printed rhythm is never wrong. "?" leaves a dashed gap for the missing note.
const BEATS = {
  semibreve: 4, dotted_minim: 3, minim: 2, dotted_crotchet: 1.5, crotchet: 1, quaver: 0.5, quaver_pair: 1, semiquavers: 1,
  rest_semibreve: 4, rest_minim: 2, rest_crotchet: 1, rest_quaver: 0.5,
};
// French rhythm names, said while clapping. Rests are left unnamed.
const RHYTHM_NAMES = { semibreve: "taa-aa-aa-aa", dotted_minim: "taa-aa-aa", minim: "taa-aa", crotchet: "taa", quaver_pair: "ta-te", semiquavers: "ta-fa-te-fe" };
const NOTE_W = { semibreve: 64, dotted_minim: 58, minim: 50, dotted_crotchet: 46, crotchet: 40, quaver: 34, quaver_pair: 60, semiquavers: 92,
  rest_semibreve: 58, rest_minim: 46, rest_crotchet: 40, rest_quaver: 34, "?": 56 };
const STEM = 38;
const nHead = (x, y, filled) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="7.4" ry="5.2" transform="rotate(-20 ${r1(x)} ${r1(y)})" fill="${filled ? "#000" : "#fff"}" stroke="#000" stroke-width="1.9"/>`;
const nStem = (x, y) => L(x + 6.6, y - 1.5, x + 6.6, y - STEM, 'stroke-width="1.8"');
const nDot = (x, y) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="2.6"/>`;
function rhythmSymbol(k, x, y, five) {
  // x is the left edge of the symbol's slot; y is the line the notes sit on.
  const c = x + (NOTE_W[k] || 40) / 2 - 4;
  switch (k) {
    case "semibreve": return `<ellipse cx="${r1(c)}" cy="${r1(y)}" rx="9.5" ry="6.2" fill="#fff" stroke="#000" stroke-width="2.6"/>`;
    case "minim": case "dotted_minim": return nHead(c, y, false) + nStem(c, y) + (k === "dotted_minim" ? nDot(c + 14, y - 2) : "");
    case "crotchet": case "dotted_crotchet": return nHead(c, y, true) + nStem(c, y) + (k === "dotted_crotchet" ? nDot(c + 14, y - 2) : "");
    case "quaver": return nHead(c, y, true) + nStem(c, y) + `<path d="M${r1(c + 6.6)} ${r1(y - STEM)} Q${r1(c + 20)} ${r1(y - STEM + 12)} ${r1(c + 16)} ${r1(y - STEM + 28)}" fill="none" stroke="#000" stroke-width="2.4"/>`;
    case "quaver_pair": case "semiquavers": {
      const xs = k === "quaver_pair" ? [c - 14, c + 14] : [c - 36, c - 12, c + 12, c + 36];
      let b = xs.map((xx) => nHead(xx, y, true) + nStem(xx, y)).join("");
      const x0 = xs[0] + 6.6, x1 = xs[xs.length - 1] + 6.6;
      b += `<rect x="${r1(x0 - 0.9)}" y="${r1(y - STEM - 1)}" width="${r1(x1 - x0 + 1.8)}" height="5" fill="#000"/>`;
      if (k === "semiquavers") b += `<rect x="${r1(x0 - 0.9)}" y="${r1(y - STEM + 8)}" width="${r1(x1 - x0 + 1.8)}" height="5" fill="#000"/>`;
      return b;
    }
    case "rest_semibreve": return `<rect x="${r1(c - 9)}" y="${r1(five ? y - 12 : y)}" width="18" height="7" fill="#000"/>`;
    case "rest_minim": return `<rect x="${r1(c - 9)}" y="${r1(y - 7)}" width="18" height="7" fill="#000"/>`;
    case "rest_crotchet": return `<path d="M${r1(c - 4)} ${r1(y - 22)} L${r1(c + 5)} ${r1(y - 11)} L${r1(c - 3)} ${r1(y - 2)} L${r1(c + 5)} ${r1(y + 8)} Q${r1(c - 7)} ${r1(y + 4)} ${r1(c)} ${r1(y + 16)}" fill="none" stroke="#000" stroke-width="3.2" stroke-linejoin="round"/>`;
    case "rest_quaver": return `<circle cx="${r1(c - 4)}" cy="${r1(y - 12)}" r="3.4"/><path d="M${r1(c - 4)} ${r1(y - 9)} Q${r1(c + 2)} ${r1(y - 7)} ${r1(c + 7)} ${r1(y - 15)} L${r1(c - 1)} ${r1(y + 10)}" fill="none" stroke="#000" stroke-width="2"/>`;
    case "?": return `<rect x="${r1(x + 4)}" y="${r1(y - 44)}" width="${NOTE_W["?"] - 8}" height="56" rx="4" fill="none" stroke="#000" stroke-width="1.6" ${DASH}/>`;
    default: return "";
  }
}
// {"type":"rhythm","time":"4/4","bars":[["crotchet","crotchet","minim"],["quaver_pair","crotchet","?"]],"names":true}
// A bar may be {"notes":[…],"label":"A"} to choose from, with "wrong":true on the one bar whose beats do not add up. "staff":true draws five lines instead of one.
function rhythm(f) {
  const tm = /^(2|3|4)\/4$/.exec(String(f.time || "4/4").trim());
  if (!tm) return null;
  const beats = Number(tm[1]);
  let bars = arr(f.bars).slice(0, 8).map((b) => (Array.isArray(b) ? { notes: b } : { notes: arr(b?.notes), label: b?.label, wrong: !!b?.wrong }));
  if (!bars.length) return null;
  // "nobars": true joins the notes with no bar lines, for "Add the bar lines". The total must fill whole bars.
  const nobars = !!f.nobars;
  if (nobars) {
    const all = bars.flatMap((b) => b.notes.map((k) => String(k).trim().toLowerCase().replace(/\s+/g, "_"))).slice(0, 16);
    if (all.some((k) => !(k in BEATS))) return null;
    const total = all.reduce((t, k) => t + BEATS[k], 0);
    if (!total || Math.abs(total / beats - Math.round(total / beats)) > 1e-9) return null;
    bars = [{ notes: all, joined: true }];
  }
  for (const b of bars) {
    if (b.joined) continue;
    b.notes = b.notes.map((k) => String(k).trim().toLowerCase().replace(/\s+/g, "_")).slice(0, 8);
    if (!b.notes.length || b.notes.some((k) => !(k in NOTE_W))) return null;
    const sum = b.notes.reduce((t, k) => t + (BEATS[k] || 0), 0);
    // A whole-bar rest fills any bar; a bar with a gap must still leave room for a note.
    if (b.notes.length === 1 && b.notes[0] === "rest_semibreve") continue;
    if (b.notes.includes("?")) { if (sum >= beats) return null; continue; }
    // "wrong": true is for "Which bar has the wrong number of beats?": that bar must really be wrong.
    if ((Math.abs(sum - beats) > 1e-9) !== !!b.wrong) return null;
  }
  const names = !!f.names, five = !!f.staff, labels = bars.some((b) => b.label);
  const widths = bars.map((b) => b.notes.reduce((t, k) => t + NOTE_W[k], 0) + 20);
  // Rows no wider than the page column; the time signature is only on the first row.
  const MAXW = 600, SIG = 40, rows = [[]];
  let w = SIG + 12;
  bars.forEach((b, i) => {
    if (rows[rows.length - 1].length && w + widths[i] > MAXW) { rows.push([]); w = 12; }
    rows[rows.length - 1].push(i); w += widths[i];
  });
  const top = labels ? 26 : 8, rowH = top + 70 + (names ? 28 : 0) + 8;
  const rowW = rows.map((r, j) => (j ? 12 : SIG + 12) + r.reduce((t, i) => t + widths[i], 0));
  const W = Math.max(...rowW) + 10, H = rowH * rows.length;
  let out = "";
  rows.forEach((r, j) => {
    const y = j * rowH + top + 50, yTop = five ? y - 24 : y - 24, yBot = five ? y + 24 : y + 24;
    let x = 8;
    const x0 = x, x1 = rowW[j];
    if (five) for (let i = -2; i <= 2; i++) out += L(x0, y + i * 12, x1, y + i * 12, 'stroke-width="1.2"');
    else out += L(x0, y, x1, y, 'stroke-width="1.4"');
    if (j === 0) {
      out += T(x + 16, y - 12, beats, "middle", 'font-size="24" font-weight="bold"') + T(x + 16, y + 12, 4, "middle", 'font-size="24" font-weight="bold"');
      x += SIG;
    }
    x += 4;
    r.forEach((i, k) => {
      const b = bars[i], bx = x;
      x += 8;
      for (const note of b.notes) {
        out += rhythmSymbol(note, x, y, five);
        if (names && RHYTHM_NAMES[note]) out += T(x + NOTE_W[note] / 2 - 4, y + 40, RHYTHM_NAMES[note], "middle", 'font-size="12"');
        x += NOTE_W[note];
      }
      x += 12;
      if (b.label) out += T((bx + x) / 2, j * rowH + 12, b.label, "middle", 'font-weight="bold" font-size="15"');
      if (b.dynamic) out += T(bx + 14, yBot + (names ? 26 : 30), b.dynamic, "start", 'font-style="italic" font-weight="bold" font-size="17" font-family="serif"');
      const last = i === bars.length - 1;
      out += L(x, yTop, x, yBot, 'stroke-width="1.6"');
      if (last) out += `<rect x="${r1(x + 4)}" y="${r1(yTop)}" width="5" height="${r1(yBot - yTop)}" fill="#000"/>`;
    });
  });
  return wrap(W, H, out);
}

// A short tune on the five-line staff: clef, key signature (C, G or F major), time signature,
// notes at their real pitch with ledger lines, bar lines and the letter names if asked.
// Beats are checked bar by bar as in "rhythm". Notes are written "G4 crotchet", "rest minim" or "?".
const LETTERS = "CDEFGAB";
const MEL_W = { semibreve: 58, dotted_minim: 54, minim: 46, dotted_crotchet: 46, crotchet: 38, quaver: 32, rest_semibreve: 52, rest_minim: 44, rest_crotchet: 38, rest_quaver: 32, "?": 50 };
const CLEFS = {
  // [diatonic number of the middle line, lowest and highest note allowed]
  treble: { mid: 34, lo: 26, hi: 42 },
  bass: { mid: 22, lo: 14, hi: 30 },
};
const KEYS = { C: [], G: [["sharp", { treble: 38, bass: 24 }]], F: [["flat", { treble: 34, bass: 20 }]] };
const dia = (p) => { const m = /^([A-G])([2-6])$/.exec(p); return m ? Number(m[2]) * 7 + LETTERS.indexOf(m[1]) : null; };
function clefSvg(kind, x, yTop) {
  const dy = yTop - 30, tr = `transform="translate(${r1(x - 4)} ${r1(dy)})"`;
  if (kind === "bass") return `<g ${tr}><path d="M24 44 Q24 28 40 29 Q56 32 54 50 Q50 72 24 88" fill="none" stroke="#000" stroke-width="3.2"/><circle cx="26" cy="43" r="4.2"/><circle cx="62" cy="36" r="2.6"/><circle cx="62" cy="48" r="2.6"/></g>`;
  return `<g ${tr}><path d="M34 104 Q28 108 30 112 Q36 116 40 108 L34 18 Q34 6 42 10 Q48 18 36 36 Q16 58 20 74 Q26 90 42 86 Q52 80 48 68 Q42 60 34 66 Q30 72 36 76" fill="none" stroke="#000" stroke-width="2.6"/></g>`;
}
const sharpSvg = (x, y) => L(x - 2, y - 11, x - 2, y + 10, 'stroke-width="1.4"') + L(x + 3, y - 12, x + 3, y + 9, 'stroke-width="1.4"') +
  L(x - 6, y - 2, x + 7, y - 5, 'stroke-width="3"') + L(x - 6, y + 5, x + 7, y + 2, 'stroke-width="3"');
const flatSvg = (x, y) => L(x - 3, y - 16, x - 3, y + 5, 'stroke-width="1.5"') + `<path d="M${r1(x - 3)} ${r1(y - 1)} Q${r1(x + 7)} ${r1(y - 7)} ${r1(x + 4)} ${r1(y + 1)} L${r1(x - 3)} ${r1(y + 5)}" fill="none" stroke="#000" stroke-width="2"/>`;
function parseMel(t) {
  const s = String(t).trim().replace(/[:_]+/g, " ").replace(/\s+/g, " ");
  if (s === "?") return { k: "?" };
  const m = /^(rest|[A-Ga-g][2-6]) (semibreve|dotted minim|minim|dotted crotchet|crotchet|quaver)$/i.exec(s);
  if (!m) return null;
  const dur = m[2].toLowerCase().replace(" ", "_");
  if (/^rest$/i.test(m[1])) return dur === "dotted_minim" || dur === "dotted_crotchet" ? null : { k: "rest_" + dur };
  return { k: dur, p: m[1].toUpperCase() };
}
// {"type":"melody","key":"G","time":"3/4","bars":[["G4 crotchet","A4 crotchet","B4 crotchet"],["D5 dotted minim"]]}
function melody(f) {
  const clef = f.clef === "bass" ? "bass" : "treble", C = CLEFS[clef];
  const key = KEYS[String(f.key || "C").trim().toUpperCase().replace(/\s*MAJOR$/, "")] ? String(f.key || "C").trim().toUpperCase().replace(/\s*MAJOR$/, "") : null;
  const tm = /^(2|3|4)\/4$/.exec(String(f.time || "4/4").trim());
  if (!key || !tm) return null;
  const beats = Number(tm[1]);
  // "dynamic": a loudness mark under the start of a bar (pp, p, mp, mf, f, ff, cresc., dim.).
  const DYN = ["pp", "p", "mp", "mf", "f", "ff", "cresc.", "dim."];
  const bars = arr(f.bars).slice(0, 8).map((b) => (Array.isArray(b) ? { notes: b } : { notes: arr(b?.notes), label: b?.label, dynamic: DYN.includes(String(b?.dynamic || "").trim()) ? String(b.dynamic).trim() : "" }));
  if (!bars.length) return null;
  for (const b of bars) {
    b.notes = b.notes.slice(0, 8).map(parseMel);
    if (!b.notes.length || b.notes.some((x) => !x)) return null;
    for (const x of b.notes) if (x.p) { x.d = dia(x.p); if (x.d == null || x.d < C.lo || x.d > C.hi) return null; }
    const sum = b.notes.reduce((t, x) => t + (BEATS[x.k] || 0), 0);
    if (b.notes.length === 1 && b.notes[0].k === "rest_semibreve") continue;
    if (b.notes.some((x) => x.k === "?") ? sum >= beats : Math.abs(sum - beats) > 1e-9) return null;
  }
  const names = !!f.names, labels = bars.some((b) => b.label);
  const acc = KEYS[key];
  const cw = clef === "bass" ? 76 : 66, lead = cw + 8 + acc.length * 14, head0 = lead + 30; // clef and key signature on every line; time signature on the first
  const widths = bars.map((b) => b.notes.reduce((t, x) => t + MEL_W[x.k], 0) + 20);
  const MAXW = 600, rows = [[]];
  let w = head0;
  bars.forEach((b, i) => {
    if (rows[rows.length - 1].length && w + widths[i] > MAXW) { rows.push([]); w = lead; }
    rows[rows.length - 1].push(i); w += widths[i];
  });
  const top = labels ? 40 : 24, rowH = top + 48 + 44 + (names ? 24 : 0);
  const rowW = rows.map((r, j) => (j ? lead : head0) + r.reduce((t, i) => t + widths[i], 0));
  const W = Math.max(...rowW) + 10, H = rowH * rows.length;
  let out = "";
  rows.forEach((r, j) => {
    const yTop = j * rowH + top, mid = yTop + 24, yBot = yTop + 48;
    const Y = (d) => mid - (d - C.mid) * 6;
    for (let i = 0; i < 5; i++) out += L(8, yTop + i * 12, rowW[j], yTop + i * 12, 'stroke-width="1.2"');
    out += L(8, yTop, 8, yBot, 'stroke-width="1.2"');
    out += clefSvg(clef, 8, yTop);
    let x = cw;
    for (const [kind, pos] of acc) { out += kind === "sharp" ? sharpSvg(x + 6, Y(pos[clef])) : flatSvg(x + 6, Y(pos[clef])); x += 14; }
    if (j === 0) {
      out += T(x + 14, yTop + 12, beats, "middle", 'font-size="24" font-weight="bold"') + T(x + 14, yTop + 36, 4, "middle", 'font-size="24" font-weight="bold"');
      x += 30;
    }
    x += 4;
    r.forEach((i) => {
      const b = bars[i], bx = x;
      x += 8;
      let beat = 0;
      const placed = [];
      for (const n of b.notes) {
        const c = x + MEL_W[n.k] / 2 - 2;
        placed.push({ n, c, beat });
        beat += BEATS[n.k] || 0;
        x += MEL_W[n.k];
      }
      // Two quavers that start on a beat are joined by a beam.
      const beamed = new Set();
      for (let k = 0; k + 1 < placed.length; k++)
        if (placed[k].n.k === "quaver" && placed[k + 1].n.k === "quaver" && Math.abs(placed[k].beat % 1) < 1e-9 && !beamed.has(k)) { beamed.add(k); beamed.add(k + 1); placed[k].pair = placed[k + 1]; }
      for (const [k, { n, c }] of placed.entries()) {
        if (n.k === "?") { out += `<rect x="${r1(c - 21)}" y="${r1(yTop - 10)}" width="42" height="68" rx="4" fill="none" stroke="#000" stroke-width="1.6" ${DASH}/>`; continue; }
        if (n.k.startsWith("rest_")) {
          if (n.k === "rest_semibreve") out += `<rect x="${r1(c - 9)}" y="${r1(mid - 12)}" width="18" height="7"/>`;
          else if (n.k === "rest_minim") out += `<rect x="${r1(c - 9)}" y="${r1(mid - 7)}" width="18" height="7"/>`;
          else out += rhythmSymbol(n.k, c - (NOTE_W[n.k] / 2 - 4), mid, true);
          continue;
        }
        const y = Y(n.d);
        // Ledger lines above or below the staff.
        for (let d = C.mid - 6; d >= n.d; d -= 2) out += L(c - 12, Y(d), c + 12, Y(d), 'stroke-width="1.4"');
        for (let d = C.mid + 6; d <= n.d; d += 2) out += L(c - 12, Y(d), c + 12, Y(d), 'stroke-width="1.4"');
        const filled = !/minim|semibreve/.test(n.k);
        if (n.k === "semibreve") out += `<ellipse cx="${r1(c)}" cy="${r1(y)}" rx="9" ry="6" fill="#fff" stroke="#000" stroke-width="2.6"/>`;
        else {
          out += nHead(c, y, filled);
          const partner = placed[k].pair || placed.find((p) => p.pair === placed[k]);
          const ref = partner ? (n.d + partner.n.d) / 2 : n.d;
          const up = ref < C.mid;
          const sx = up ? c + 6.6 : c - 6.6;
          let tip = up ? y - 36 : y + 36;
          if (partner) {
            const ys = [y, Y(partner.n.d)];
            tip = up ? Math.min(...ys) - 36 : Math.max(...ys) + 36;
          } else tip = up ? Math.min(tip, mid) : Math.max(tip, mid);
          out += L(sx, y + (up ? -1.5 : 1.5), sx, tip, 'stroke-width="1.8"');
          if (placed[k].pair) {
            const px = placed[k].pair.c + (up ? 6.6 : -6.6);
            out += `<rect x="${r1(Math.min(sx, px) - 0.9)}" y="${r1(up ? tip - 1 : tip - 4)}" width="${r1(Math.abs(px - sx) + 1.8)}" height="5"/>`;
          } else if (n.k === "quaver" && !partner) {
            out += up ? `<path d="M${r1(sx)} ${r1(tip)} Q${r1(sx + 13)} ${r1(tip + 12)} ${r1(sx + 10)} ${r1(tip + 26)}" fill="none" stroke="#000" stroke-width="2.4"/>`
              : `<path d="M${r1(sx)} ${r1(tip)} Q${r1(sx + 13)} ${r1(tip - 12)} ${r1(sx + 10)} ${r1(tip - 26)}" fill="none" stroke="#000" stroke-width="2.4"/>`;
          }
          if (/dotted/.test(n.k)) out += nDot(c + 13, n.d % 2 === C.mid % 2 ? y - 5 : y);
        }
        if (names) out += T(c, yBot + 44, n.p[0], "middle", 'font-size="14" font-weight="bold"');
      }
      x += 12;
      if (b.label) out += T((bx + x) / 2, j * rowH + 12, b.label, "middle", 'font-weight="bold" font-size="15"');
      if (b.dynamic) out += T(bx + 14, yBot + (names ? 26 : 30), b.dynamic, "start", 'font-style="italic" font-weight="bold" font-size="17" font-family="serif"');
      out += L(x, yTop, x, yBot, 'stroke-width="1.6"');
      if (i === bars.length - 1) out += `<rect x="${r1(x + 4)}" y="${r1(yTop)}" width="5" height="48"/>`;
    });
  });
  return wrap(W, H, out);
}

const RENDERERS = {
  triangle, polygon, circle, angles, parallel_lines: parallelLines, coordinate_grid: coordinateGrid,
  number_line: numberLine, bar_chart: (f) => axesChart(f, "bar"), line_graph: (f) => axesChart(f, "line"),
  pie_chart: pieChart, venn, table, cuboid, cylinder, cone, prism,
  picture: renderPicture, circuit: renderCircuit, clock, fraction, rhythm, melody, ...SCIENCE_RENDERERS, ...TECH_RENDERERS, ...MAP_RENDERERS, ...SOCIAL_RENDERERS,
};

// Returns an SVG string, or null if the spec can't be drawn.
// opts.color: false draws library pictures in black and white (for photocopying).
export function renderFigure(fig, opts = {}) {
  if (!fig || fig.kind === "upload") return null;
  const fn = RENDERERS[fig.type];
  if (!fn) return null;
  try { return fn(fig, opts); } catch { return null; }
}

export function svgSize(svg) {
  const m = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg || "");
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 400, height: 260 };
}

// Uploaded images: only allow https URLs or inline image data.
export function safeImageSrc(src) {
  const s = String(src || "");
  return /^https:\/\//i.test(s) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s) ? s : null;
}

// ---------- answer spaces for drawing ----------
export const ANSWER_SPACES = [
  { id: "lines", label: "Lines (writing)" },
  { id: "work", label: "Blank space (working, calculations)" },
  { id: "box", label: "Blank box (drawing)" },
  { id: "grid", label: "Square grid (graphs, constructions)" },
  { id: "dots", label: "Isometric dots (3D sketches)" },
];
export const SPACE_HEIGHTS = { s: 140, m: 230, l: 340 };

// Drawing spaces are marked by the teacher; "lines" and "work" are typed online and AI-marked.
export function isDrawing(space) {
  return ["box", "grid", "dots"].includes(space?.type);
}

export function answerSpaceSvg(space, width = 620) {
  const h = SPACE_HEIGHTS[space?.size] || SPACE_HEIGHTS.m;
  let b = `<rect x="1" y="1" width="${width - 2}" height="${h - 2}" fill="#fff" stroke="#000" stroke-width="1.2"/>`;
  if (space?.type === "grid") {
    const g = 18;
    for (let x = g; x < width - 1; x += g) b += `<line x1="${x}" y1="1" x2="${x}" y2="${h - 1}" stroke="#aaa" stroke-width="${(x / g) % 5 === 0 ? 0.9 : 0.4}"/>`;
    for (let y = g; y < h - 1; y += g) b += `<line x1="1" y1="${y}" x2="${width - 1}" y2="${y}" stroke="#aaa" stroke-width="${(y / g) % 5 === 0 ? 0.9 : 0.4}"/>`;
  } else if (space?.type === "dots") {
    const gx = 20, gy = gx * Math.sin(Math.PI / 3);
    for (let r = 1, y = gy; y < h - 4; r++, y += gy)
      for (let x = (r % 2 ? gx / 2 : gx); x < width - 4; x += gx) b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.3" fill="#777"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" width="${width}" height="${h}">${b}</svg>`;
}
