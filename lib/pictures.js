// Picture library: line drawings of lab apparatus, lab set-ups, circuits, workshop tools and
// safety signs, drawn in code so they copy nothing. They come in colour (the default) or in black
// and white for photocopying. Every picture must still make sense in black and white: colour is
// never the only clue (the luminous flame is shaded, the non-luminous one has its inner cone).
// Each picture knows its parts, so it can be labelled with letters (A, B, C…), part names, or nothing.
// Specs:
//   {type:"picture", id:"bunsen_burner", labels:"letters"|"names"|"none", parts:["barrel","collar"], flame:"non-luminous"}
//   {type:"picture", items:["beaker","test_tube","sign_flammable"], labels:"letters"}   (a row: "Name apparatus A, B, C")
//   {type:"circuit", items:["cell","cell","switch","bulb"], branches:[["bulb"],["bulb"]], open:true, labels:"letters"}

import { WAVE_PARTS } from "./scienceDiagrams.js";

const SW = 'stroke="#000" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"';
// Two palettes. Outlines stay black in both, so colour copies and photocopies stay sharp.
const BW = {
  liquid: "#d6d6d6", flameOuter: "#fff", flameInner: "#e4e4e4", luminous: "#e4e4e4", metal: "#fff", metalDark: "#fff",
  wood: "#fff", rubber: "#bdbdbd", thermo: "#6a6a6a", thermoBulb: "#9a9a9a", grip: "#cfcfcf", plastic: "#fff",
  tapeCase: "#fff", tapeBlade: "#fff", frame: "#fff", sand: "#000", mud: "#d6d6d6", jacket: "#fff", cork: "#9a9a9a",
  arrow: "#000", steam: "#000", signEdge: "#000", warnFill: "#fff", noRing: "#000", mustFill: "#000", aidFill: "#000",
};
const COLOR = {
  liquid: "#bfe0f7", flameOuter: "#d6e6ff", flameInner: "#3f7be0", luminous: "#ffc93c", metal: "#d5dbe3", metalDark: "#9aa4b1",
  wood: "#e6b979", rubber: "#c8553d", thermo: "#d7263d", thermoBulb: "#d7263d", grip: "#d64541", plastic: "#f0b429",
  tapeCase: "#f4c430", tapeBlade: "#fde68a", frame: "#2f6fb5", sand: "#8a5a2b", mud: "#c9a56b", jacket: "#e4f3fd", cork: "#b07a45",
  arrow: "#1f5fbf", steam: "#7a8ea6", signEdge: "#d0021b", warnFill: "#ffd400", noRing: "#d0021b", mustFill: "#1f5fbf", aidFill: "#1f8a4c",
};
// Colours a teacher or the AI can give a liquid ("liquidColor"); ignored in black and white.
export const LIQUID_COLORS = {
  blue: "#8fc1ee", green: "#9fd8a5", red: "#f2a0a0", yellow: "#f7e38a", brown: "#c9a56b", purple: "#c9a6e6", orange: "#f7c08a",
};
let K = COLOR; // set by renderPicture for each drawing
const liq = (o) => (K === COLOR && LIQUID_COLORS[o?.liquidColor]) || K.liquid;
const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="13"';

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (v) => Math.round(v * 10) / 10;
const num = (v, d) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (v) => String(Math.round(v * 100) / 100);

// The default stroke attributes, minus any that "extra" sets itself (a repeated attribute breaks the
// SVG when it is turned into an image for the PDF and Word files).
const attrs = (extra = "") => {
  const own = new Set([...extra.matchAll(/([a-z-]+)=/g)].map((m) => m[1]));
  return SW.split(/\s+(?=[a-z-]+=)/).filter((a) => !own.has(a.split("=")[0])).join(" ") + (extra ? " " + extra : "");
};
const path = (d, fill = "#fff", extra = "") => `<path d="${d}" fill="${fill}" ${attrs(extra)}/>`;
const shade = (d, fill = K.liquid) => `<path d="${d}" fill="${fill}" stroke="none"/>`;
const line = (x1, y1, x2, y2, w = 1.8) =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#000" stroke-width="${w}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
const rect = (x, y, w, h, rx = 0, fill = "#fff", extra = "") =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${fill}" ${attrs(extra)}/>`;
const circ = (cx, cy, r, fill = "#fff", extra = "") => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${fill}" ${attrs(extra)}/>`;
const text = (x, y, s, a = "middle", extra = "") =>
  `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;
// A glass tube along a polyline: a thick black stroke with a white core.
const tube = (pts, w = 9) => {
  const p = pts.map((q) => q.map(r1).join(",")).join(" ");
  return `<polyline points="${p}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"/><polyline points="${p}" fill="none" stroke="#fff" stroke-width="${w - 3.6}" stroke-linejoin="round"/>`;
};
const rot = ([x, y], deg) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
// Puts a drawn item into a bigger drawing (move, then turn, then scale) and moves its part points too.
function place(item, x = 0, y = 0, s = 1, deg = 0) {
  const at = (p) => { const [a, b] = rot([p[0] * s, p[1] * s], deg); return [x + a, y + b, p[2]]; };
  const parts = {};
  for (const [k, p] of Object.entries(item.parts || {})) parts[k] = at(p);
  return { svg: `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(deg)}) scale(${s})">${item.svg}</g>`, parts, at };
}
// Keeps the part of a polygon below the line y = yCut (for liquid in a tilted tube).
function clipBelow(pts, yCut) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ain = a[1] >= yCut, bin = b[1] >= yCut;
    if (ain) out.push(a);
    if (ain !== bin) { const t = (yCut - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), yCut]); }
  }
  return out;
}
const poly = (pts) => "M" + pts.map((p) => p.map(r1).join(" ")).join(" L") + " Z";

// ---------------- apparatus ----------------
function beaker(o) {
  let s = "";
  const lv = o.liquid ? 140 - 100 * clamp(num(o.level, 0.5), 0.1, 0.9) : null;
  if (lv) s += shade(`M20 ${lv} L100 ${lv} L100 134 Q100 140 94 140 L26 140 Q20 140 20 134 Z`, liq(o)) + line(20, lv, 100, lv, 1.2);
  s += path("M10 15 Q20 16 20 26 L20 134 Q20 140 26 140 L94 140 Q100 140 100 134 L100 18 Q100 15 103 14", "none");
  for (const y of [50, 70, 90, 110]) s += line(88, y, 100, y, 1.2);
  return { w: 116, h: 146, svg: s, parts: { spout: [12, 15, "l"], marks: [94, 70, "r"], ...(lv ? { liquid: [60, (lv + 140) / 2] } : {}), base: [60, 140, "r"] } };
}

function conicalFlask(o) {
  let s = "";
  const xl = (y) => 48 - ((y - 52) * 34) / 78;
  if (o.liquid) {
    const L = 140 - 80 * clamp(num(o.level, 0.4), 0.1, 0.8);
    s += shade(`M${r1(xl(L))} ${L} L${r1(120 - xl(L))} ${L} L106 130 Q110 140 100 140 L20 140 Q10 140 14 130 Z`, liq(o)) + line(xl(L), L, 120 - xl(L), L, 1.2);
  }
  s += path("M44 8 L48 12 L48 52 L14 130 Q10 140 20 140 L100 140 Q110 140 106 130 L72 52 L72 12 L76 8", "none");
  const parts = { mouth: [46, 9, "l"], neck: [72, 32, "r"], body: [96, 110, "r"] };
  if (o.liquid) parts.liquid = [60, 128];
  return { w: 120, h: 146, svg: s, parts };
}

function testTube(o) {
  let s = "";
  if (o.liquid) {
    const L = 148 - 110 * clamp(num(o.level, 0.35), 0.1, 0.8);
    s += shade(`M15 ${L} L35 ${L} L35 138 A10 10 0 0 1 15 138 Z`, liq(o)) + line(15, L, 35, L, 1.2);
  }
  s += path("M11 8 L15 12 L15 138 A10 10 0 0 0 35 138 L35 12 L39 8", "none");
  const parts = { mouth: [13, 10, "l"], ...(o.liquid ? { liquid: [25, 136, "r"] } : {}), bottom: [30, 146, "r"] };
  return { w: 50, h: 154, svg: s, parts };
}

function testTubeRack() {
  let s = "";
  for (const x of [52, 132]) s += path(`M${x - 10} 6 L${x - 10} 90 A10 10 0 0 0 ${x + 10} 90 L${x + 10} 6`);
  s += rect(8, 34, 204, 12, 0, K.wood) + rect(8, 104, 204, 12, 0, K.wood) + rect(8, 34, 12, 82, 0, K.wood) + rect(200, 34, 12, 82, 0, K.wood);
  for (const x of [52, 92, 132, 172]) s += `<ellipse cx="${x}" cy="40" rx="11" ry="3.2" fill="#fff" ${SW}/>`;
  for (const x of [52, 132]) s += line(x - 10, 40, x - 10, 46, 1.8) + line(x + 10, 40, x + 10, 46, 1.8);
  return { w: 220, h: 120, svg: s, parts: { test_tube: [142, 18, "r"], rack: [206, 80, "r"] } };
}

function bunsenBurner(o) {
  let s = "";
  const flame = ["luminous", "non-luminous"].includes(o.flame) ? o.flame : "none";
  if (flame === "non-luminous") s += path("M57 72 C 50 48, 60 28, 65 6 C 70 28, 80 48, 73 72 Z", K.flameOuter) + path("M60 72 L65 46 L70 72", K.flameInner);
  if (flame === "luminous")
    s += path("M56 72 C 42 52, 52 32, 58 18 C 60 10, 64 2, 68 4 C 66 14, 74 22, 78 34 C 84 50, 80 62, 74 72 Z", K.luminous);
  s += rect(74, 160, 46, 10, 0, K.metal) + line(120, 160, 120, 170, 1.8);
  s += path("M14 194 L116 194 L108 178 L22 178 Z", K.metalDark);
  s += rect(56, 72, 18, 106, 0, K.metal) + rect(51, 134, 28, 18, 2, K.metalDark) + rect(60, 139, 10, 8, 1, "#000");
  const parts = { barrel: [56, 102, "l"], collar: [79, 150, "r"], air_hole: [62, 145, "l"], base: [24, 186, "l"], gas_inlet: [118, 165, "r"] };
  if (flame !== "none") parts.flame = [70, 26, "r"];
  if (flame === "non-luminous") parts.inner_cone = [63, 62, "l"];
  return { w: 130, h: 198, svg: s, parts };
}

function tripodGauze() {
  let s = path("M26 37 L8 136") + path("M154 37 L172 136") + line(90, 37, 90, 128, 1.8);
  s += rect(18, 31, 144, 6, 0, K.metalDark) + rect(6, 24, 168, 7, 0, K.metal);
  for (let x = 12; x < 172; x += 6) s += line(x, 24, x, 31, 0.7);
  return { w: 180, h: 140, svg: s, parts: { gauze: [150, 27, "r"], tripod: [165, 100, "r"] } };
}

function filterFunnel(o) {
  let s = path("M8 14 L112 14 L66 72 L66 136 L54 144 L54 72 Z");
  if (o.paper !== false) s += path("M18 18 L102 18 L60 68 Z", "none", 'stroke-dasharray="4 3"');
  const parts = { cone: [100, 26, "r"], stem: [66, 110, "r"] };
  if (o.paper !== false) parts.filter_paper = [32, 30, "l"];
  return { w: 120, h: 148, svg: s, parts };
}

function measuringCylinder(o) {
  const max = [10, 25, 50, 100, 250, 500, 1000].includes(num(o.max, 100)) ? num(o.max, 100) : 100;
  const y0 = 226, y1 = 34, yOf = (v) => y0 - ((y0 - y1) * v) / max;
  let s = "";
  const v = o.value != null && o.value !== "" ? clamp(num(o.value, 0), 0, max) : null;
  if (v != null) {
    const y = yOf(v);
    s += shade(`M40 ${r1(y - 5)} Q60 ${r1(y + 5)} 80 ${r1(y - 5)} L80 236 L40 236 Z`, liq(o)) + path(`M40 ${r1(y - 5)} Q60 ${r1(y + 5)} 80 ${r1(y - 5)}`, "none", 'stroke-width="1.3"');
  }
  s += path("M32 12 Q40 13 40 20 L40 236 L80 236 L80 16", "none") + path("M14 250 L106 250 L96 236 L24 236 Z");
  for (let i = 0; i <= 50; i++) {
    const y = yOf((max * i) / 50), big = i % 5 === 0;
    s += line(80 - (big ? 14 : 7), y, 80, y, big ? 1.3 : 0.8);
    if (i % 5 === 0) s += text(86, y, fmt((max * i) / 50), "start", 'font-size="10"');
  }
  s += text(86, 16, "cm³", "start", 'font-size="10"');
  const parts = { spout: [34, 13, "l"], scale: [74, yOf(max * 0.7), "l"], base: [22, 245, "l"] };
  if (v != null) parts.meniscus = [60, yOf(v), "l"];
  return { w: 116, h: 254, svg: s, parts };
}

function thermometer(o) {
  let lo = num(o.min, -10), hi = num(o.max, 110);
  if (!(hi > lo)) [lo, hi] = [-10, 110];
  const range = hi - lo;
  const minor = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((m) => range / m <= 70) || 20;
  const every = [0.2, 1, 2, 20].includes(minor) ? 5 : 10;
  const y0 = 226, y1 = 26, yOf = (v) => y0 - ((y0 - y1) * (v - lo)) / range;
  const v = clamp(num(o.value, lo + range * 0.25), lo, hi);
  let s = rect(30, 8, 18, 236, 9) + circ(39, 252, 13, K.thermoBulb);
  s += `<rect x="37" y="${r1(yOf(v))}" width="4" height="${r1(244 - yOf(v))}" fill="${K.thermo}"/>`;
  const steps = Math.round(range / minor);
  for (let i = 0; i <= steps; i++) {
    const val = lo + i * minor, y = yOf(val), big = i % every === 0;
    s += line(big ? 42 : 44.5, y, 48, y, big ? 1.1 : 0.7);
    if (big) s += text(53, y, fmt(val), "start", 'font-size="10"');
  }
  s += text(53, 10, "°C", "start", 'font-size="10"');
  return { w: 84, h: 268, svg: s, parts: { bulb: [30, 254, "l"], thread: [39, (yOf(v) + 240) / 2, "l"], stem: [30, 30, "l"], scale: [74, yOf(lo + range * 0.6), "r"] } };
}

function evaporatingDish(o) {
  let s = "";
  if (o.liquid !== false) s += shade("M17 34 Q 30 55 70 56 Q 110 55 123 34 Z", liq(o)) + line(17, 34, 123, 34, 1.2);
  s += path("M12 18 Q16 60 70 62 Q124 60 128 18", "none") + line(6, 18, 134, 18);
  const parts = { dish: [124, 40, "r"] };
  if (o.liquid !== false) parts.liquid = [60, 46, "l"];
  return { w: 140, h: 66, svg: s, parts };
}

function dropper() {
  const s = path("M18 58 L18 26 Q18 8 30 8 Q42 8 42 26 L42 58 Z", K.rubber) + path("M23 58 L23 160 L28 192 L32 192 L37 160 L37 58");
  return { w: 60, h: 196, svg: s, parts: { teat: [42, 30, "r"], tube: [37, 110, "r"], tip: [30, 192, "r"] } };
}

function spatula() {
  let s = path("M46 22 L18 19 Q8 25 18 31 L46 28 Z") + rect(46, 22, 140, 6) + path("M186 20 Q200 12 214 16 Q228 25 214 34 Q200 38 186 30 Z");
  s += `<ellipse cx="206" cy="25" rx="9" ry="5" fill="none" stroke="#000" stroke-width="0.9"/>`;
  return { w: 232, h: 50, svg: s, parts: { blade: [16, 25, "l"], handle: [116, 28, "l"], spoon: [222, 28, "r"] } };
}

function testTubeHolder() {
  let s = path("M128 26 L56 20 Q32 18 32 30 Q32 42 56 40 L128 34", "none") + path("M60 22 Q50 30 60 38", "none");
  s += rect(128, 22, 100, 16, 7, K.wood);
  for (const x of [150, 175, 200]) s += line(x, 26, x + 12, 26, 0.7) + line(x + 6, 33, x + 18, 33, 0.7);
  return { w: 236, h: 56, svg: s, parts: { jaws: [34, 30, "l"], handle: [210, 38, "r"] } };
}

// ---------------- set-ups ----------------
function filtration() {
  const flask = place(conicalFlask({ liquid: true, level: 0.25 }), 0, 104);
  let s = flask.svg;
  s += path("M8 14 L112 14 L66 72 L66 136 L54 144 L54 72 Z");
  s += shade("M30 38 L90 38 L60 68 Z", K.mud) + line(30, 38, 90, 38, 1.2);
  for (const [x, y] of [[57, 62], [62, 64], [60, 58], [55, 57], [65, 57], [60, 66], [52, 52], [68, 52], [58, 54], [63, 52]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="${K.sand}"/>`;
  s += path("M18 18 L102 18 L60 68 Z", "none", 'stroke-width="1.1"');
  s += `<path d="M60 150 q-3 5 0 7 q3 -2 0 -7 Z" fill="${K === COLOR ? "#5aa0d8" : "#000"}"/>`;
  return {
    w: 120, h: 252, svg: s,
    parts: { funnel: [104, 22, "r"], filter_paper: [28, 30, "l"], mixture: [44, 42, "l"], residue: [55, 57, "l"], filtrate: [80, 236, "r"], flask: [110, 236, "r"] },
  };
}

function evaporation() {
  const tri = place(tripodGauze(), 0, 110);
  const dish = place(evaporatingDish({ liquid: true }), 20, 72);
  const burner = place(bunsenBurner({ flame: "non-luminous" }), 90 - 65 * 0.55, 140, 0.55);
  let s = tri.svg + burner.svg + dish.svg;
  for (const x of [72, 92, 112]) s += path(`M${x} 66 q-6 -8 0 -16 q6 -8 0 -16 q-6 -8 0 -16`, "none", `stroke="${K.steam}" stroke-width="1.2"`);
  return {
    w: 180, h: 252, svg: s,
    parts: { steam: [112, 30, "r"], dish: [138, 108, "r"], solution: [40, 116, "l"], gauze: [168, 137, "r"], tripod: [20, 200, "l"], flame: [93, 155, "r"], burner: [90 - 65 * 0.55 + 56 * 0.55, 200, "l"] },
  };
}

function distillation() {
  const tri = place(tripodGauze(), 110 - 72, 230, 0.8);
  const burner = place(bunsenBurner({ flame: "non-luminous" }), 110 - 65 * 0.42, 257, 0.42);
  let s = tri.svg + burner.svg;
  // flask with liquid and boiling chips
  s += shade("M62.3 205 A48 48 0 0 0 157.7 205 Z") + line(62.3, 205, 157.7, 205, 1.2);
  for (const [x, y] of [[98, 238], [112, 242], [124, 236]]) s += circ(x, y, 2.4, "#fff", 'stroke-width="1"');
  s += path("M101 86 L101 154 A48 48 0 1 0 119 154 L119 86", "none");
  // condenser (local frame turned along the slope)
  const ang = 21.7, S = [176, 131], at = (p) => { const [a, b] = rot(p, ang); return [S[0] + a, S[1] + b]; };
  const jacket = [at([28, -15]), at([200, -15]), at([200, 15]), at([28, 15])];
  const nozzle = (x, side) => [at([x - 6, side * 15]), at([x - 6, side * 32]), at([x + 6, side * 32]), at([x + 6, side * 15])];
  s += path(poly(jacket), K.jacket) + path(poly(nozzle(186, 1)), K.jacket) + path(poly(nozzle(44, -1)), K.jacket);
  const E = at([228, 0]);
  s += tube([[119, 108], S, E, [E[0], E[1] + 46]]);
  // water arrows
  const arrow = (from, to) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]], m = Math.hypot(dx, dy), u = [dx / m, dy / m];
    const h1 = [to[0] - u[0] * 8 - u[1] * 4, to[1] - u[1] * 8 + u[0] * 4], h2 = [to[0] - u[0] * 8 + u[1] * 4, to[1] - u[1] * 8 - u[0] * 4];
    return `<line x1="${r1(from[0])}" y1="${r1(from[1])}" x2="${r1(to[0])}" y2="${r1(to[1])}" stroke="${K.arrow}" stroke-width="1.6"/><path d="${poly([to, h1, h2])}" fill="${K.arrow}"/>`;
  };
  s += arrow(at([186, 58]), at([186, 36])) + arrow(at([44, -36]), at([44, -58]));
  // receiver
  const rec = place(conicalFlask({ liquid: true, level: 0.18 }), E[0] - 60, E[1] + 22);
  s += rec.svg + `<path d="M${r1(E[0])} ${r1(E[1] + 52)} q-3 5 0 7 q3 -2 0 -7 Z" fill="#000"/>`;
  // stopper and thermometer
  s += rect(97, 78, 26, 12, 2, K.cork) + rect(107, 14, 6, 96, 3) + circ(110, 112, 4.5, K.thermoBulb);
  return {
    w: 470, h: 372, svg: s,
    parts: {
      thermometer: [107, 40, "l"], flask: [62, 185, "l"], mixture: [70, 215, "l"], boiling_chips: [98, 238, "l"],
      condenser: at([120, -15]).concat("r"), water_out: at([44, -50]).concat("r"), water_in: at([186, 46]).concat("r"),
      distillate: [E[0] + 30, E[1] + 150, "r"], receiver: [E[0] + 44, E[1] + 112, "r"],
      gauze: [56, 251, "l"], burner: [110 - 65 * 0.42 + 56 * 0.42, 310, "l"],
    },
  };
}

function heatingTestTube() {
  const bx = 70, by = 120, bs = 0.8;
  const burner = place(bunsenBurner({ flame: "non-luminous" }), bx, by, bs);
  const T = [bx + 65 * bs, by + 30 * bs];
  const deg = 40;
  const [rx, ry] = rot([25, 148], deg);
  const tx = T[0] - rx, ty = T[1] - ry;
  const tubePt = (p) => { const [a, b] = rot(p, deg); return [tx + a, ty + b]; };
  // liquid: tube inside below a level line, kept level (horizontal)
  const inside = [[15, 12]];
  for (let a = 180; a >= 0; a -= 15) inside.push([25 + 10 * Math.cos((a * Math.PI) / 180), 138 + 10 * Math.sin((a * Math.PI) / 180)]);
  inside.push([35, 12]);
  const g = inside.map(tubePt), yCut = tubePt([25, 104])[1];
  const liq = clipBelow(g, yCut);
  let s = burner.svg + shade(poly(liq), K.liquid);
  const xs = liq.filter((p) => Math.abs(p[1] - yCut) < 0.01).map((p) => p[0]);
  if (xs.length === 2) s += line(xs[0], yCut, xs[1], yCut, 1.2);
  s += place(testTube({}), tx, ty, 1, deg).svg;
  const J = tubePt([25, 40]);
  s += place(testTubeHolder(), J[0] - 40 * 0.7, J[1] - 30 * 0.7, 0.7).svg;
  return {
    w: 350, h: 282, svg: s,
    parts: { test_tube: tubePt([35, 70]).concat("r"), holder: [J[0] + 120, J[1] + 5, "r"], liquid: tubePt([18, 128]).concat("l"), flame: [bx + 70 * bs, by + 20 * bs, "r"], burner: [bx + 56 * bs, by + 110 * bs, "l"] },
  };
}

// ---------------- signs ----------------
const flameShape = (cx, cy, k = 1, fill = "#000") => {
  const P = (x, y) => `${r1(cx + x * k)} ${r1(cy + y * k)}`;
  return `<path d="M${P(0, -28)} C${P(-10, -14)} ${P(-18, -4)} ${P(-16, 8)} C${P(-14, 20)} ${P(-6, 26)} ${P(0, 26)} C${P(10, 26)} ${P(16, 18)} ${P(14, 6)} C${P(13, -2)} ${P(8, -6)} ${P(6, -14)} C${P(4, -6)} ${P(2, -2)} ${P(-2, 0)} C${P(0, -8)} ${P(2, -18)} ${P(0, -28)} Z" fill="${fill}"/>`;
};
// Standard sign colours: red diamond (hazard), yellow triangle (warning), red ring (do not),
// blue circle (must do), green square (first aid). Black and white keeps the same shapes.
const diamond = (inner) => `<path d="M60 4 L116 60 L60 116 L4 60 Z" fill="#fff" stroke="${K.signEdge}" stroke-width="${K === COLOR ? 6 : 4}" stroke-linejoin="round"/>${inner}`;
const triangleSign = (inner) => `<path d="M60 8 L114 106 L6 106 Z" fill="${K.warnFill}" stroke="#000" stroke-width="5" stroke-linejoin="round"/>${inner}`;
const noSign = (inner) => `${inner}<circle cx="60" cy="60" r="50" fill="none" stroke="${K.noRing}" stroke-width="8"/><line x1="25" y1="25" x2="95" y2="95" stroke="${K.noRing}" stroke-width="8"/>`;
const mustSign = (inner) => `<circle cx="60" cy="60" r="54" fill="${K.mustFill}"/>${inner}`;
const B = (x1, y1, x2, y2, w = 6, c = "#000") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot = (x, y, r, c = "#000") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const drop = (x, y) => `<path d="M${x} ${y} q-4 7 0 9 q4 -2 0 -9 Z" fill="#000"/>`;

const SIGNS = {
  sign_flammable: ["Flammable", () => diamond(flameShape(60, 56, 1) + `<rect x="40" y="86" width="40" height="5" fill="#000"/>`)],
  sign_toxic: ["Toxic (poisonous)", () => diamond(
    B(40, 66, 80, 90) + B(80, 66, 40, 90) + [[40, 66], [80, 66], [40, 90], [80, 90]].map(([x, y]) => dot(x, y, 4.5)).join("") +
    dot(60, 46, 15) + `<rect x="52" y="54" width="16" height="12" rx="2" fill="#000"/>` + dot(54, 45, 4, "#fff") + dot(66, 45, 4, "#fff") + `<path d="M60 50 L57 56 L63 56 Z" fill="#fff"/>`)],
  sign_corrosive: ["Corrosive", () => diamond(
    B(34, 36, 50, 50, 8) + B(34, 36, 50, 50, 4, "#fff") + B(86, 36, 70, 50, 8) + B(86, 36, 70, 50, 4, "#fff") + drop(52, 56) + drop(52, 68) + drop(68, 56) + drop(68, 68) +
    `<path d="M32 82 L50 82 Q52 78 56 82 L88 82 L88 90 L32 90 Z" fill="#000"/>`)],
  sign_explosive: ["Explosive", () => diamond(
    dot(60, 62, 11) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return B(60 + 16 * Math.cos(r), 62 + 16 * Math.sin(r), 60 + 30 * Math.cos(r), 62 + 30 * Math.sin(r), 4); }).join("") +
    [[38, 40], [84, 44], [40, 84], [82, 82]].map(([x, y]) => dot(x, y, 3)).join(""))],
  sign_radioactive: ["Radioactive", () => triangleSign(dot(60, 76, 4) + [90, 210, 330].map((c) => {
    const p = (a, r) => { const t = ((c + a) * Math.PI) / 180; return `${r1(60 + r * Math.cos(t))} ${r1(76 + r * Math.sin(t))}`; };
    return `<path d="M${p(-30, 8)} L${p(-30, 24)} A24 24 0 0 1 ${p(30, 24)} L${p(30, 8)} A8 8 0 0 0 ${p(-30, 8)} Z" fill="#000"/>`;
  }).join(""))],
  sign_harmful: ["Harmful (irritant)", () => diamond(`<rect x="54" y="30" width="12" height="42" rx="4" fill="#000"/>` + dot(60, 86, 7))],
  sign_oxidising: ["Oxidising", () => diamond(flameShape(60, 46, 0.75) + `<circle cx="60" cy="76" r="11" fill="none" stroke="#000" stroke-width="6"/><rect x="40" y="92" width="40" height="4" fill="#000"/>`)],
  sign_carcinogenic: ["Carcinogenic (can cause cancer)", () => diamond(
    dot(60, 40, 10) + `<path d="M36 94 Q36 58 60 56 Q84 58 84 94 Z" fill="#000"/>` +
    `<path d="M60 64 L63 72 L71 72 L65 77 L67 85 L60 80 L53 85 L55 77 L49 72 L57 72 Z" fill="#fff"/>`)],
  sign_high_voltage: ["Danger: high voltage", () => triangleSign(`<path d="M66 38 L48 76 L60 76 L52 100 L74 64 L62 64 L72 38 Z" fill="#000"/>`)],
  sign_no_smoking: ["No smoking", () => noSign(`<rect x="26" y="62" width="60" height="10" fill="#fff" stroke="#000" stroke-width="2"/><rect x="74" y="62" width="12" height="10" fill="#000"/>` +
    `<path d="M32 58 q-6 -8 0 -14 q6 -6 0 -14" fill="none" stroke="#000" stroke-width="2.4"/>`)],
  sign_no_naked_flames: ["No naked flames", () => noSign(B(60, 64, 60, 96, 5) + flameShape(60, 46, 0.7))],
  sign_wear_goggles: ["Wear eye goggles", () => mustSign(
    `<rect x="26" y="50" width="30" height="24" rx="10" fill="#fff"/><rect x="64" y="50" width="30" height="24" rx="10" fill="#fff"/><rect x="54" y="58" width="12" height="6" fill="#fff"/>` +
    B(20, 60, 26, 60, 4, "#fff") + B(94, 60, 100, 60, 4, "#fff"))],
  sign_first_aid: ["First aid", () => `<rect x="6" y="6" width="108" height="108" rx="6" fill="${K.aidFill}"/><path d="M50 26 H70 V50 H94 V70 H70 V94 H50 V70 H26 V50 H50 Z" fill="#fff"/>`],
};

// ---------------- workshop tools ----------------
function clawHammer() {
  let s = rect(60, 50, 170, 15, 7, K.wood);
  for (const x of [190, 202, 214]) s += line(x, 52, x, 63, 0.7);
  s += path("M46 48 Q48 22 96 8 L98 16 Q66 28 62 48 Z", K.metalDark) + line(56, 36, 86, 16, 1.1);
  s += path("M46 46 L62 46 L62 86 L65 92 L65 104 L43 104 L43 92 L46 86 Z", K.metalDark);
  return { w: 236, h: 110, svg: s, parts: { face: [43, 100, "l"], head: [46, 66, "l"], claw: [94, 12, "r"], handle: [160, 65, "r"] } };
}

function handSaw() {
  let teeth = "M14 78";
  for (let x = 14; x < 206; x += 8) { const y = 78 + ((x - 14) * 18) / 196; teeth += ` L${x + 4} ${r1(y + 5)} L${x + 8} ${r1(y + 1)}`; }
  let s = path(`M14 62 L210 30 L210 98 L${14} 78 Z`, K.metal) + path(`${teeth}`, "none", 'stroke-width="1.2"');
  s += path("M206 26 L262 18 Q284 20 286 44 L284 104 Q270 114 248 108 L206 102 Z", K.wood) + path("M232 44 Q244 36 262 40 L262 78 Q248 86 234 80 Z", "#fff");
  return { w: 292, h: 118, svg: s, parts: { blade: [100, 60, "l"], teeth: [60, 88, "l"], handle: [286, 70, "r"] } };
}

function hacksaw() {
  let s = path("M30 70 L30 22 L244 22 L244 70", "none", 'stroke-width="5"') + path("M30 70 L30 22 L244 22 L244 70", "none", `stroke="${K.frame}" stroke-width="1.4"`);
  s += rect(26, 66, 222, 7, 0, K.metal);
  for (let x = 28; x < 246; x += 6) s += line(x, 73, x + 3, 76, 0.8);
  s += path("M244 40 L272 40 Q290 44 290 66 L288 118 Q276 126 262 120 L246 74 Z", K.frame) + path("M258 56 L276 56 L276 96 L266 100 Z");
  s += rect(18, 62, 8, 14, 2, K.metalDark) + path("M14 58 L6 52 L6 86 L14 80 Z", K.metal);
  return { w: 298, h: 128, svg: s, parts: { frame: [140, 22, "r"], blade: [100, 72, "l"], handle: [288, 90, "r"], wing_nut: [8, 70, "l"] } };
}

function pliers() {
  let s = path("M112 50 L252 16 Q260 18 258 26 L120 64 Z", K.metal) + path("M112 62 L252 96 Q260 94 258 86 L120 48 Z", K.metal);
  s += path("M180 34 L252 16 Q260 18 258 26 L184 46 Z", K.grip) + path("M180 78 L252 96 Q260 94 258 86 L184 66 Z", K.grip);
  s += path("M16 52 L60 44 L104 46 L108 56 L104 66 L60 68 L16 60 Z", K.metal) + line(16, 56, 104, 56, 1.2);
  for (const x of [26, 34, 42, 50]) s += line(x, 50, x, 62, 0.7);
  s += path("M70 47 L80 56 L70 65", "none", 'stroke-width="1.2"') + circ(112, 56, 7, K.metalDark);
  return { w: 264, h: 112, svg: s, parts: { jaws: [20, 56, "l"], cutter: [76, 65, "l"], joint: [112, 63, "l"], handles: [240, 98, "r"] } };
}

function screwdriver() {
  let s = path("M10 28 L30 26 L30 34 L10 32 Z", K.metal) + rect(30, 27, 122, 6, 0, K.metal) + path("M152 22 L164 16 L244 16 Q254 30 244 44 L164 44 L152 38 Z", K.plastic);
  for (const y of [22, 30, 38]) s += line(172, y, 238, y, 0.7);
  return { w: 254, h: 60, svg: s, parts: { tip: [12, 30, "l"], shank: [90, 33, "l"], handle: [244, 40, "r"] } };
}

function tapeMeasure() {
  let s = rect(130, 112, 100, 12, 0, K.tapeBlade);
  for (let x = 136; x < 230; x += 6) s += line(x, 112, x, (x - 136) % 30 === 0 ? 119 : 116, 0.8);
  s += rect(228, 106, 5, 22, 1, "#000");
  s += rect(18, 20, 116, 108, 22, K.tapeCase) + circ(76, 74, 26) + circ(76, 74, 6, K.metalDark) + rect(86, 12, 24, 8, 3, K.metalDark);
  return { w: 240, h: 136, svg: s, parts: { case: [20, 74, "l"], lock: [110, 14, "r"], tape: [190, 124, "r"], hook: [233, 108, "r"] } };
}

function trySquare() {
  let s = rect(20, 20, 28, 166, 2, K.wood) + rect(36, 22, 152, 14, 0, K.metal);
  for (const y of [70, 120, 160]) s += circ(34, y, 3, K.metal);
  for (const x of [28, 38]) s += circ(x + 2, 29, 2, K.metal);
  return { w: 196, h: 192, svg: s, parts: { stock: [20, 110, "l"], blade: [150, 36, "r"], rivets: [34, 160, "r"] } };
}

// ---------------- batch B: more apparatus ----------------
function retortStand() {
  let s = rect(10, 250, 140, 14, 2, K.metalDark) + rect(40, 10, 8, 240, 2, K.metal);
  s += rect(52, 95, 70, 8, 2, K.metal) + rect(34, 90, 20, 18, 2, K.metalDark) + circ(44, 99, 3, "#000");
  s += path("M122 92 Q138 86 146 96", "none", 'stroke-width="3"') + path("M122 106 Q138 112 146 102", "none", 'stroke-width="3"');
  s += rect(120, 92, 6, 14, 1, K.cork);
  return { w: 160, h: 268, svg: s, parts: { base: [20, 257, "l"], rod: [40, 180, "l"], boss: [34, 96, "l"], clamp: [146, 99, "r"] } };
}

function roundBottomFlask(o) {
  let s = "";
  if (o.liquid) {
    const L = 162 - 80 * clamp(num(o.level, 0.4), 0.1, 0.8), dx = Math.sqrt(52 * 52 - (L - 110) ** 2);
    s += shade(`M${r1(60 - dx)} ${r1(L)} A52 52 0 ${L < 110 ? 1 : 0} 0 ${r1(60 + dx)} ${r1(L)} Z`, liq(o)) + line(60 - dx, L, 60 + dx, L, 1.2);
  }
  s += path("M48 8 L52 12 L52 60 A52 52 0 1 0 68 60 L68 12 L72 8", "none");
  const parts = { neck: [68, 34, "r"], body: [108, 120, "r"] };
  if (o.liquid) parts.liquid = [40, 148, "l"];
  return { w: 120, h: 168, svg: s, parts };
}

function burette(o) {
  const y0 = 20, y1 = 240, yOf = (v) => y0 + ((y1 - y0) * v) / 50;
  const v = clamp(num(o.value, 12.5), 0, 50);
  let s = shade(`M36 ${r1(yOf(v) - 3)} Q44 ${r1(yOf(v) + 3)} 52 ${r1(yOf(v) - 3)} L52 252 L36 252 Z`, liq(o));
  s += path(`M36 ${r1(yOf(v) - 3)} Q44 ${r1(yOf(v) + 3)} 52 ${r1(yOf(v) - 3)}`, "none", 'stroke-width="1.1"');
  s += path("M36 8 L36 252 L52 252 L52 8", "none");
  for (let i = 0; i <= 50; i++) {
    const y = yOf(i), big = i % 5 === 0;
    s += line(52 - (big ? 9 : 5), y, 52, y, big ? 1.1 : 0.7);
    if (i % 10 === 0) s += text(57, y, String(i), "start", 'font-size="10"');
  }
  s += text(57, 8, "cm³", "start", 'font-size="10"');
  s += rect(38, 252, 12, 12, 1, K.metal) + rect(24, 255, 40, 6, 2, K.metalDark) + path("M40 264 L48 264 L46 292 L42 292 Z");
  return { w: 90, h: 298, svg: s, parts: { scale: [52, yOf(30), "r"], meniscus: [36, yOf(v), "l"], tap: [24, 258, "l"], jet: [46, 286, "r"] } };
}

function pipette(o) {
  let s = "";
  if (o.liquid) s += shade("M37.6 60 L42.4 60 L42.4 106 Q54 112 54 140 Q54 168 42.4 174 L41 254 L39 254 L37.6 174 Q26 168 26 140 Q26 112 37.6 106 Z", liq(o));
  s += path("M37 8 L37 106 Q26 112 26 140 Q26 168 37 174 L39 258 L41 258 L43 174 Q54 168 54 140 Q54 112 43 106 L43 8", "none");
  s += line(33, 50, 47, 50, 1.4);
  return { w: 80, h: 264, svg: s, parts: { mark: [47, 50, "r"], stem: [37, 24, "l"], bulb: [54, 140, "r"], tip: [40, 256, "l"] } };
}

function gasJar() {
  let s = path("M20 30 L20 176 Q20 182 26 182 L94 182 Q100 182 100 176 L100 30", "none") + rect(10, 22, 100, 7, 1, K.jacket);
  return { w: 120, h: 188, svg: s, parts: { cover: [110, 25, "r"], jar: [100, 110, "r"] } };
}

function handLens() {
  let s = path("M94 92 L150 148 Q156 154 150 160 Q144 166 138 160 L82 104 Z", K.wood);
  s += circ(60, 60, 44, K.metalDark, 'stroke-width="1.8"') + circ(60, 60, 38, K === COLOR ? "#e4f3fd" : "#fff");
  s += path("M36 44 Q44 30 60 26", "none", 'stroke-width="1.2"');
  return { w: 166, h: 168, svg: s, parts: { lens: [60, 76, "l"], frame: [18, 50, "l"], handle: [146, 156, "r"] } };
}

// ---------------- batch B: set-ups ----------------
function collectingGas(o) {
  const flask = place(conicalFlask({ liquid: true, level: 0.25, liquidColor: o.liquidColor }), 10, 90);
  let s = shade("M200 140 L410 140 L410 246 L200 246 Z") + line(200, 140, 410, 140, 1.2);
  s += flask.svg + rect(56, 88, 28, 14, 2, K.cork);
  s += tube([[70, 96], [70, 40], [230, 40], [230, 226], [300, 226], [300, 206]]);
  s += path("M200 112 L200 246 L410 246 L410 112", "none");
  s += path("M270 196 L270 76 Q270 70 276 70 L324 70 Q330 70 330 76 L330 196", "#fff") + shade("M271 150 L329 150 L329 195 L271 195 Z") + line(271, 150, 329, 150, 1.2);
  s += rect(258, 196, 84, 10, 3, K.metal);
  for (const [x, y] of [[301, 186], [297, 172], [303, 160]]) s += circ(x, y, 2.6, "#fff", 'stroke-width="1"');
  return {
    w: 420, h: 252, svg: s,
    parts: { flask: [118, 200, "l"], reactants: [40, 222, "l"], delivery_tube: [70, 70, "l"], gas_jar: [330, 90, "r"], gas: [300, 110, "r"], water: [380, 200, "r"], shelf: [342, 201, "r"], trough: [410, 236, "r"] },
  };
}

function chromatography() {
  const bk = place(beaker({ liquid: true, level: 0.12 }), 20, 40);
  let s = bk.svg;
  s += rect(66, 40, 28, 134, 0, "#fff", 'stroke-width="1.2"');
  s += line(66, 66, 94, 66, 1) + `<line x1="66" y1="156" x2="94" y2="156" stroke="#000" stroke-width="1" stroke-dasharray="3 2"/>`;
  s += circ(80, 156, 3.2, "#000", 'stroke-width="0.8"');
  const spots = K === COLOR ? ["#e0a800", "#2f6fb5", "#d64541"] : ["#bbb", "#777", "#444"];
  [[80, 84], [80, 104], [80, 126]].forEach(([x, y], i) => (s += `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.5" fill="${spots[i]}"/>`));
  s += rect(10, 32, 140, 7, 3, K.metal);
  return {
    w: 160, h: 190, svg: s,
    parts: { rod: [150, 35, "r"], paper: [66, 50, "l"], solvent_front: [94, 66, "r"], spots: [86, 104, "r"], baseline: [66, 156, "l"], solvent: [100, 172, "r"], beaker: [40, 120, "l"] },
  };
}

// ---------------- batch B: physics and simple machines ----------------
function barMagnet(o) {
  let s = "";
  const arrow = (x, y) => `<path d="M${x + 5} ${y} L${x - 4} ${r1(y - 4)} L${x - 4} ${r1(y + 4)} Z" fill="#000"/>`;
  if (o.field) for (let k = 1; k <= 3; k++) {
    s += path(`M90 74 C ${60 - 15 * k} ${74 - 30 * k}, ${240 + 15 * k} ${74 - 30 * k}, 210 74`, "none", 'stroke-width="1.1"') + arrow(150, 74 - 22.5 * k);
    s += path(`M90 86 C ${60 - 15 * k} ${86 + 30 * k}, ${240 + 15 * k} ${86 + 30 * k}, 210 86`, "none", 'stroke-width="1.1"') + arrow(150, 86 + 22.5 * k);
  }
  s += rect(90, 66, 60, 28, 0, K === COLOR ? "#d64541" : "#fff") + rect(150, 66, 60, 28, 0, K === COLOR ? "#2f6fb5" : "#bdbdbd");
  s += text(120, 81, "N", "middle", `font-weight="bold" font-size="16" fill="${K === COLOR ? "#fff" : "#000"}"`) + text(180, 81, "S", "middle", `font-weight="bold" font-size="16" fill="${K === COLOR ? "#fff" : "#000"}"`);
  const parts = { north: [96, 92, "l"], south: [204, 92, "r"] };
  if (o.field) parts.field_lines = [226, 40, "r"];
  return { w: 300, h: 160, svg: s, parts };
}

function springBalance(o) {
  const max = [1, 5, 10, 20, 50, 100].includes(num(o.max, 10)) ? num(o.max, 10) : 10;
  const y0 = 50, y1 = 210, yOf = (v) => y0 + ((y1 - y0) * v) / max;
  const v = clamp(num(o.value, max * 0.4), 0, max);
  let s = circ(50, 18, 9, "none", 'stroke-width="2.4"') + rect(28, 28, 44, 200, 8, K.metal) + rect(42, 38, 16, 182, 2);
  let z = "M50 40";
  const yp = yOf(v), n = 12;
  for (let i = 1; i <= n; i++) z += ` L${i % 2 ? 44 : 56} ${r1(40 + ((yp - 44) * i) / n)}`;
  s += path(z + ` L50 ${r1(yp)}`, "none", 'stroke-width="1.2"');
  s += rect(38, yp - 2, 24, 4, 1, K === COLOR ? "#d64541" : "#000");
  for (let i = 0; i <= 20; i++) { const y = yOf((max * i) / 20); s += line(i % 2 ? 66 : 62, y, 72, y, i % 2 ? 0.7 : 1.1); }
  for (let i = 0; i <= 10; i += 2) s += text(78, yOf((max * i) / 10), fmt((max * i) / 10), "start", 'font-size="10"');
  s += text(78, 36, "N", "start", 'font-size="10"');
  s += path("M50 228 L50 248 Q50 260 40 260 Q32 260 32 252", "none", 'stroke-width="2.4"');
  return { w: 104, h: 266, svg: s, parts: { ring: [41, 18, "l"], spring: [44, (40 + yp) / 2, "l"], pointer: [38, yp, "l"], scale: [72, yOf(max * 0.8), "r"], hook: [32, 252, "l"] } };
}

function lever() {
  let s = path("M170 70 L150 110 L190 110 Z", K.metalDark) + rect(20, 60, 300, 10, 2, K.wood);
  s += rect(30, 28, 44, 32, 2, K.metalDark);
  s += line(300, 12, 300, 48, 2.2) + `<path d="M300 58 L294 46 L306 46 Z" fill="#000"/>`;
  return { w: 340, h: 116, svg: s, parts: { load: [30, 44, "l"], effort: [300, 20, "r"], fulcrum: [190, 104, "r"], lever: [240, 70, "r"] } };
}

function pulley() {
  let s = rect(60, 8, 120, 10, 2, K.wood) + line(120, 18, 120, 50, 3);
  s += line(92, 50, 92, 172, 1.6) + line(148, 50, 148, 150, 1.6);
  s += circ(120, 50, 28, K.metal) + circ(120, 50, 5, K.metalDark);
  s += path("M92 50 A28 28 0 0 1 148 50", "none", 'stroke-width="1.6"');
  s += rect(72, 172, 40, 34, 2, K.metalDark);
  s += `<path d="M148 168 L142 156 L154 156 Z" fill="#000"/>`;
  return { w: 220, h: 212, svg: s, parts: { support: [180, 13, "r"], wheel: [148, 36, "r"], rope: [148, 110, "r"], load: [72, 190, "l"], effort: [148, 166, "r"] } };
}

// ---------------- batch B: farm tools ----------------
function jembe() {
  let s = rect(60, 38, 200, 14, 6, K.wood) + path("M46 58 L66 58 L80 124 L18 124 Z", K.metal) + rect(42, 32, 28, 28, 5, K.metalDark);
  return { w: 270, h: 130, svg: s, parts: { blade: [22, 118, "l"], eye: [42, 40, "l"], handle: [220, 52, "r"] } };
}

function forkJembe() {
  let s = rect(60, 38, 200, 14, 6, K.wood) + path("M18 58 L82 58 L82 66 L18 66 Z", K.metal);
  for (const x of [22, 40, 58, 76]) s += path(`M${x - 4} 66 L${x + 4} 66 L${x + 1} 126 L${x - 1} 126 Z`, K.metal);
  s += rect(42, 32, 28, 28, 5, K.metalDark);
  return { w: 270, h: 132, svg: s, parts: { prongs: [18, 110, "l"], eye: [42, 40, "l"], handle: [220, 52, "r"] } };
}

function panga() {
  let s = path("M80 40 L236 28 Q272 26 270 42 Q252 64 80 60 Z", K.metal) + rect(10, 38, 74, 24, 9, K.wood);
  for (const x of [28, 52]) s += circ(x, 50, 3, K.metal);
  return { w: 280, h: 72, svg: s, parts: { blade: [200, 34, "r"], edge: [170, 60, "r"], handle: [10, 50, "l"], rivets: [28, 50, "l"] } };
}

function slasher() {
  let s = rect(10, 30, 204, 10, 4, K.wood) + path("M206 26 L232 26 Q252 30 252 60 L252 122 Q250 130 242 126 L236 62 Q234 46 206 44 Z", K.metal);
  return { w: 262, h: 134, svg: s, parts: { blade: [252, 96, "r"], handle: [60, 40, "l"] } };
}

function rake() {
  let s = rect(40, 58, 224, 10, 4, K.wood) + rect(30, 10, 12, 112, 2, K.metal);
  for (let y = 16; y <= 116; y += 12.5) s += line(30, y, 12, y, 2.2);
  return { w: 272, h: 130, svg: s, parts: { teeth: [12, 22, "l"], head: [42, 110, "r"], handle: [220, 68, "r"] } };
}

function spade() {
  let s = rect(18, 6, 44, 12, 5, K.wood) + rect(34, 16, 12, 150, 3, K.wood);
  s += path("M32 160 L48 160 L52 182 L28 182 Z", K.metalDark) + path("M12 182 L68 182 L68 244 Q40 262 12 244 Z", K.metal);
  return { w: 80, h: 262, svg: s, parts: { grip: [18, 12, "l"], shaft: [46, 90, "r"], blade: [68, 220, "r"] } };
}

function wheelbarrow() {
  let s = line(10, 50, 206, 110, 3) + line(84, 96, 78, 136, 3) + line(150, 98, 150, 116, 2);
  s += path("M40 36 L206 36 L184 100 L74 100 Z", K === COLOR ? "#2f8a4c" : "#fff");
  s += circ(210, 110, 24, K === COLOR ? "#333" : "#fff", 'stroke-width="2"') + circ(210, 110, 7, K.metal);
  return { w: 244, h: 142, svg: s, parts: { tray: [206, 40, "r"], wheel: [234, 110, "r"], handles: [12, 50, "l"], legs: [79, 130, "l"] } };
}

function wateringCan() {
  let s = path("M152 104 L242 30 L250 38 L162 118 Z", K === COLOR ? "#2f8a4c" : "#fff");
  s += circ(252, 30, 10, K.metal);
  for (const [dx, dy] of [[-3, -3], [3, -2], [0, 3], [4, 4], [-4, 3]]) s += `<circle cx="${252 + dx}" cy="${30 + dy}" r="1" fill="#000"/>`;
  s += path("M60 40 L160 40 L160 132 Q160 138 154 138 L66 138 Q60 138 60 132 Z", K === COLOR ? "#2f8a4c" : "#fff");
  s += path("M74 40 Q74 8 110 8 Q146 8 146 40", "none", 'stroke-width="5"');
  return { w: 270, h: 144, svg: s, parts: { rose: [262, 30, "r"], spout: [200, 70, "r"], handle: [74, 22, "l"], body: [60, 100, "l"] } };
}

function secateurs() {
  let s = path("M112 50 L252 16 Q260 18 258 26 L120 64 Z", K.metal) + path("M112 62 L252 96 Q260 94 258 86 L120 48 Z", K.metal);
  s += path("M180 34 L252 16 Q260 18 258 26 L184 46 Z", K.grip) + path("M180 78 L252 96 Q260 94 258 86 L184 66 Z", K.grip);
  s += path("M132 50 L140 54 L132 58 L140 62", "none", 'stroke-width="1.2"');
  s += path("M18 50 Q50 24 112 50 L112 58 Q60 46 18 50 Z", K.metal) + path("M28 62 Q60 74 112 62 L112 68 Q60 84 24 66 Z", K.metalDark);
  s += circ(112, 56, 7, K.metalDark);
  return { w: 264, h: 110, svg: s, parts: { blade: [30, 44, "l"], anvil: [30, 68, "l"], spring: [136, 62, "l"], handles: [240, 98, "r"] } };
}

// ---------------- batch C: instruments named in the learning outcomes ----------------
// A metal or wooden bar drawn as a thick black stroke with a coloured core (for legs and rods).
const bar = (d, w = 7, fill = K.metal) =>
  `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w - 3.4}" stroke-linecap="round" stroke-linejoin="round"/>`;

function beamBalance() {
  let s = rect(100, 182, 60, 10, 2, K.metalDark) + rect(124, 64, 12, 118, 2, K.metal);
  s += path("M130 52 L123 64 L137 64 Z", "#000") + rect(30, 46, 200, 6, 2, K.metal);
  s += line(130, 46, 130, 22, 1.6) + path("M116 22 Q130 16 144 22", "none", 'stroke-width="1.2"');
  for (const x of [36, 224]) s += line(x, 52, x - 16, 138, 1) + line(x, 52, x + 16, 138, 1) + path(`M${x - 22} 138 Q${x} 156 ${x + 22} 138 Z`, K.metal);
  return { w: 260, h: 196, svg: s, parts: { beam: [230, 49, "r"], pointer: [130, 28, "r"], pivot: [123, 64, "l"], pans: [14, 140, "l"], base: [160, 188, "r"] } };
}

function electronicBalance(o) {
  const v = fmt(num(o.value, 125.4));
  let s = rect(104, 64, 12, 8, 1, K.metalDark) + rect(50, 56, 120, 8, 3, K.metalDark);
  s += path("M20 72 L200 72 L210 132 L10 132 Z", K.metal);
  s += rect(30, 92, 92, 26, 3, K === COLOR ? "#1d2a22" : "#fff") + text(116, 106, `${v} g`, "end", `font-size="15" font-weight="bold" fill="${K === COLOR ? "#7cfc9a" : "#000"}"`);
  s += circ(150, 105, 7, K.metalDark) + circ(178, 105, 7, K.metalDark) + text(150, 122, "ON", "middle", 'font-size="8"') + text(178, 122, "TARE", "middle", 'font-size="8"');
  return { w: 220, h: 140, svg: s, parts: { pan: [170, 60, "r"], display: [30, 105, "l"], tare: [185, 105, "r"], on_off: [143, 108, "l"] } };
}

function ruler(o) {
  const cm = 26, x0 = 20, v = clamp(num(o.value, 7.4), 0.1, 15);
  let s = rect(10, 40, 426, 30, 2, K.wood) + rect(x0, 18, v * cm, 20, 2, K.metalDark);
  for (let i = 0; i <= 150; i++) {
    const x = x0 + (i * cm) / 10, h = i % 10 === 0 ? 12 : i % 5 === 0 ? 8 : 5;
    s += line(x, 40, x, 40 + h, i % 10 === 0 ? 1 : 0.6);
    if (i % 10 === 0) s += text(x, 62, String(i / 10), "middle", 'font-size="9"');
  }
  s += text(431, 62, "cm", "end", 'font-size="9"');
  return { w: 446, h: 76, svg: s, parts: { object: [x0 + v * cm, 28, "r"], zero: [x0, 52, "l"], scale: [300, 70, "r"] } };
}

function stopwatch(o) {
  const v = clamp(num(o.value, 23), 0, 60);
  let s = rect(76, 20, 8, 12, 1, K.metalDark) + rect(68, 8, 24, 14, 3, K.metalDark);
  s += `<g transform="rotate(40 80 110)">${rect(76, 32, 8, 12, 1, K.metalDark)}</g>`;
  s += circ(80, 110, 66, K.metal) + circ(80, 110, 56);
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, r2 = i % 5 === 0 ? 46 : 50;
    s += line(80 + r2 * Math.sin(a), 110 - r2 * Math.cos(a), 80 + 55 * Math.sin(a), 110 - 55 * Math.cos(a), i % 5 === 0 ? 1.2 : 0.6);
  }
  for (const n of [0, 15, 30, 45]) { const a = (n * 6 * Math.PI) / 180; s += text(80 + 36 * Math.sin(a), 111 - 36 * Math.cos(a), String(n || 60), "middle", 'font-size="10"'); }
  const a = (v * 6 * Math.PI) / 180;
  s += `<line x1="80" y1="110" x2="${r1(80 + 48 * Math.sin(a))}" y2="${r1(110 - 48 * Math.cos(a))}" stroke="${K === COLOR ? "#d7263d" : "#000"}" stroke-width="2" stroke-linecap="round"/>` + circ(80, 110, 3.5, "#000");
  s += text(80, 134, "s", "middle", 'font-size="9"');
  return { w: 160, h: 182, svg: s, parts: { start: [92, 14, "r"], reset: [125, 43, "r"], dial: [24, 120, "l"], hand: [80 + 30 * Math.sin(a), 110 - 30 * Math.cos(a), v < 30 ? "r" : "l"] } };
}

function lightMicroscope() {
  let s = path("M30 318 L190 318 L180 300 L40 300 Z", K.metalDark);
  s += path("M150 300 L150 210 Q152 140 118 96 L104 106 Q134 146 132 210 L132 300 Z", K.metalDark);
  s += line(101, 240, 132, 240, 2.4) + `<ellipse cx="83" cy="240" rx="18" ry="6" fill="${K.jacket}" ${SW}/>`;
  s += rect(68, 40, 30, 70, 2, K.metal) + rect(72, 14, 22, 26, 2, K.metalDark);
  s += path("M62 110 L104 110 L98 122 L68 122 Z", K.metalDark) + path("M70 122 L80 122 L80 150 L72 150 Z", K.metal) + path("M86 122 L96 122 L94 142 L86 142 Z", K.metal);
  s += rect(30, 170, 116, 10, 1, K.metalDark) + rect(68, 180, 30, 7, 1, K.metalDark);
  s += line(42, 167, 64, 165, 3) + line(102, 165, 124, 167, 3);
  s += circ(141, 150, 13, K.metalDark) + circ(141, 182, 8, K.metalDark);
  return {
    w: 220, h: 324, svg: s,
    parts: {
      eyepiece: [72, 24, "l"], body_tube: [68, 70, "l"], nosepiece: [62, 114, "l"], objective: [72, 146, "l"], stage: [30, 175, "l"], diaphragm: [68, 184, "l"], mirror: [65, 240, "l"],
      coarse_knob: [154, 150, "r"], fine_knob: [149, 182, "r"], clips: [124, 167, "r"], arm: [150, 260, "r"], base: [185, 310, "r"],
    },
  };
}

function magnetsPair(o) {
  const like = o.facing === "like";
  const red = K === COLOR ? "#d64541" : "#fff", blue = K === COLOR ? "#2f6fb5" : "#bdbdbd", tc = K === COLOR ? "#fff" : "#000";
  const mag = (x, left) => rect(x, 30, 65, 28, 0, left === "N" ? red : blue) + rect(x + 65, 30, 65, 28, 0, left === "N" ? blue : red)
    + text(x + 32, 45, left, "middle", `font-weight="bold" font-size="16" fill="${tc}"`) + text(x + 97, 45, left === "N" ? "S" : "N", "middle", `font-weight="bold" font-size="16" fill="${tc}"`);
  let s = mag(20, "N") + mag(200, like ? "S" : "N");
  if (o.arrows !== false) {
    const arr = (x1, x2) => { const d = Math.sign(x2 - x1); return line(x1, 82, x2, 82, 1.8) + `<path d="M${x2} 82 L${x2 - d * 9} 77 L${x2 - d * 9} 87 Z" fill="#000"/>`; };
    s += like ? arr(110, 60) + arr(240, 290) : arr(100, 145) + arr(250, 205);
  }
  return { w: 350, h: 98, svg: s, parts: {} };
}

function fireTriangle(o) {
  let s = `<path d="M130 24 L240 210 L20 210 Z" fill="${K === COLOR ? "#fff1e6" : "#fff"}" stroke="${K === COLOR ? "#d64541" : "#000"}" stroke-width="7" stroke-linejoin="round"/>`;
  s += flameShape(130, 150, 1.3, K === COLOR ? "#f08a24" : "#9a9a9a");
  const t = o.labels === "letters" ? ["A", "B", "C"] : o.labels === "none" ? ["", "", ""] : ["HEAT", "OXYGEN", "FUEL"];
  s += `<text x="62" y="112" text-anchor="middle" transform="rotate(-59 62 112)" font-weight="bold" font-size="15">${t[0]}</text>`;
  s += `<text x="198" y="112" text-anchor="middle" transform="rotate(59 198 112)" font-weight="bold" font-size="15">${t[1]}</text>`;
  s += text(130, 230, t[2], "middle", 'font-weight="bold" font-size="15"');
  return { w: 260, h: 244, svg: s, parts: {} };
}

function fireExtinguisher() {
  const red = K === COLOR ? "#d64541" : "#fff";
  let s = bar("M110 70 Q160 78 160 140 L160 222", 7, K === COLOR ? "#333" : "#fff") + rect(154, 220, 12, 26, 2, K.metalDark);
  s += rect(50, 80, 80, 210, 16, red) + rect(58, 150, 64, 60, 3, "#fff") + text(90, 180, "CO₂", "middle", 'font-size="11" font-weight="bold"');
  s += path("M70 80 L70 58 L110 58 L110 80 Z", K.metalDark);
  s += path("M66 52 L132 38 L134 45 L70 60 Z", K.metalDark) + path("M72 64 L126 64 L126 70 L74 70 Z", K.metalDark);
  s += circ(118, 54, 4, "none", 'stroke-width="1.6"') + line(110, 54, 122, 54, 1.4);
  s += circ(60, 70, 8) + line(60, 70, 64, 65, 1.2);
  return { w: 200, h: 296, svg: s, parts: { handle: [134, 42, "r"], pin: [122, 55, "r"], gauge: [52, 70, "l"], hose: [160, 150, "r"], nozzle: [166, 240, "r"], cylinder: [50, 230, "l"] } };
}

// ---------------- batch C: Pre-Technical Studies tools ----------------
function steelRule() {
  const cm = 26, x0 = 20;
  let s = rect(10, 15, 426, 26, 2, K.metal);
  for (let i = 0; i <= 150; i++) {
    const x = x0 + (i * cm) / 10, h = i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5;
    s += line(x, 15, x, 15 + h, i % 10 === 0 ? 1 : 0.6);
    if (i % 10 === 0) s += text(x, 33, String(i / 10), "middle", 'font-size="9"');
  }
  s += circ(427, 28, 3);
  return { w: 446, h: 50, svg: s, parts: { zero: [12, 28, "l"], scale: [250, 15, "r"] } };
}

function callipers() {
  let s = bar("M71 26 Q16 110 58 214 L68 222") + bar("M79 26 Q134 110 92 214 L82 222");
  s += path("M62 20 Q75 0 88 20", "none", 'stroke-width="3"') + circ(75, 22, 8, K.metalDark);
  return { w: 150, h: 230, svg: s, parts: { joint: [83, 22, "r"], legs: [118, 110, "r"], tips: [62, 220, "l"] } };
}

function divider() {
  let s = bar("M56 38 L30 226") + bar("M64 38 L90 226") + rect(54, 4, 12, 22, 2, K.metalDark) + circ(60, 32, 8, K.metalDark);
  return { w: 120, h: 232, svg: s, parts: { handle: [66, 12, "r"], joint: [52, 32, "l"], legs: [79, 150, "r"], points: [30, 226, "l"] } };
}

function markingGauge() {
  let s = rect(10, 52, 240, 12, 2, K.wood) + path("M24 64 L28 74 L32 64", "#000");
  s += rect(156, 10, 8, 12, 1, K.metal) + circ(160, 12, 8, K.metal) + rect(140, 20, 40, 80, 4, K.wood);
  s += rect(140, 52, 40, 12, 0, "none", 'stroke-width="1"');
  return { w: 260, h: 106, svg: s, parts: { spur: [28, 74, "l"], stem: [80, 52, "l"], stock: [180, 84, "r"], thumbscrew: [168, 12, "r"] } };
}

function dotPunch() {
  let s = path("M40 18 L12 25 L40 32 Z", K.metal) + rect(40, 16, 168, 18, 3, K.metal) + rect(206, 13, 22, 24, 3, K.metal);
  for (let x = 90; x < 170; x += 5) s += line(x, 17, x + 3, 33, 0.6);
  return { w: 236, h: 50, svg: s, parts: { point: [14, 25, "l"], grip: [130, 34, "r"], head: [228, 25, "r"] } };
}

function scriber() {
  let s = path("M30 22 L4 25 L30 28 Z", K.metal) + rect(30, 22, 160, 6, 2, K.metal) + bar("M190 25 Q208 25 212 8", 6);
  s += rect(80, 19, 60, 12, 2, K.metal);
  for (let x = 84; x < 140; x += 4) s += line(x, 19, x + 2, 31, 0.6);
  return { w: 226, h: 44, svg: s, parts: { point: [6, 25, "l"], grip: [110, 31, "r"], bent_end: [212, 10, "r"] } };
}

function markingKnife() {
  let s = path("M90 22 L22 22 L8 40 L90 40 Z", K.metal) + line(22, 22, 30, 40, 1) + rect(88, 18, 140, 26, 9, K.wood);
  return { w: 236, h: 56, svg: s, parts: { blade: [10, 38, "l"], handle: [220, 31, "r"] } };
}

function drawingBoard() {
  let s = rect(40, 20, 260, 200, 4, K === COLOR ? "#f3dfb6" : "#fff") + rect(90, 50, 170, 130, 0, "#fff", 'stroke-width="1.2"');
  for (const [x, y] of [[86, 46], [252, 46], [86, 172], [252, 172]]) s += rect(x, y, 12, 12, 0, K === COLOR ? "#e8e0c8" : "#eee", 'stroke-width="0.8"');
  s += rect(40, 96, 252, 14, 1, K.jacket) + rect(14, 60, 26, 90, 3, K.wood);
  return { w: 310, h: 228, svg: s, parts: { board: [300, 200, "r"], paper: [260, 70, "r"], head: [14, 105, "l"], blade: [292, 103, "r"] } };
}

function setSquares() {
  const f = K === COLOR ? "#d8eefc" : "#fff";
  let s = path("M20 170 L160 170 L20 30 Z", f) + path("M42 150 L112 150 L42 80 Z", "#fff", 'stroke-width="1"');
  s += path("M190 170 L280 170 L190 14 Z", f) + path("M206 154 L250 154 L206 78 Z", "#fff", 'stroke-width="1"');
  s += text(28, 46, "45°", "start", 'font-size="10"') + text(146, 162, "45°", "end", 'font-size="10"');
  s += text(195, 40, "30°", "start", 'font-size="10"') + text(266, 162, "60°", "end", 'font-size="10"');
  return { w: 296, h: 178, svg: s, parts: { set_45: [90, 100, "l"], set_30_60: [235, 92, "r"] } };
}

function compass() {
  let s = bar("M76 38 L36 214") + bar("M84 38 L118 206") + path("M114 204 L124 206 L126 222 Z", K === COLOR ? "#333" : "#000");
  s += line(36, 214, 34, 226, 1.4) + line(56, 120, 104, 120, 2) + circ(80, 120, 7, K.metalDark);
  s += rect(72, 4, 16, 20, 4, K.metalDark) + circ(80, 32, 9, K.metal);
  return { w: 160, h: 232, svg: s, parts: { handle: [88, 12, "r"], hinge: [71, 32, "l"], screw: [87, 120, "r"], needle: [34, 224, "l"], pencil: [126, 220, "r"] } };
}

function protractor() {
  let s = path("M20 160 A140 140 0 0 1 300 160 Z", K === COLOR ? "#d8eefc" : "#fff") + path("M60 160 A100 100 0 0 1 260 160", "none", 'stroke-width="0.8"');
  for (let d = 0; d <= 180; d++) {
    const a = (d * Math.PI) / 180, L = d % 10 === 0 ? 14 : d % 5 === 0 ? 9 : 5;
    s += line(160 + 140 * Math.cos(a), 160 - 140 * Math.sin(a), 160 + (140 - L) * Math.cos(a), 160 - (140 - L) * Math.sin(a), d % 10 === 0 ? 0.9 : 0.5);
    if (d % 10 === 0) s += text(160 + 116 * Math.cos(a), 160 - 116 * Math.sin(a), String(d), "middle", 'font-size="8"');
  }
  s += line(152, 160, 168, 160, 1.2) + line(160, 152, 160, 160, 1.2);
  return { w: 320, h: 170, svg: s, parts: { centre: [160, 158, "l"], scale: [270, 70, "r"], baseline: [40, 160, "l"] } };
}

function sawTeeth(x1, x2, y) {
  let d = `M${x1} ${y}`;
  for (let x = x1; x < x2; x += 6) d += ` L${x + 3} ${y + 4} L${x + 6} ${y}`;
  return path(d, "none", 'stroke-width="1"');
}

function tenonSaw() {
  let s = rect(14, 40, 200, 50, 0, K.metal) + sawTeeth(14, 212, 90) + rect(14, 32, 200, 12, 2, K === COLOR ? "#c9a227" : "#bdbdbd");
  s += path("M206 30 L262 22 Q284 24 286 48 L284 104 Q270 114 248 108 L206 98 Z", K.wood) + path("M232 46 Q244 38 262 42 L262 80 Q248 88 234 82 Z", "#fff");
  return { w: 292, h: 114, svg: s, parts: { back: [100, 32, "l"], blade: [60, 62, "l"], teeth: [40, 92, "l"], handle: [286, 72, "r"] } };
}

function copingSaw() {
  let s = bar("M40 118 L40 24 L220 24 L220 118", 6) + line(40, 118, 220, 118, 1.2) + sawTeeth(44, 216, 118);
  s += rect(222, 110, 64, 16, 8, K.wood) + rect(30, 112, 10, 12, 2, K.metalDark);
  return { w: 292, h: 130, svg: s, parts: { frame: [130, 24, "r"], blade: [90, 120, "l"], handle: [286, 118, "r"] } };
}

function woodChisel() {
  let s = rect(20, 22, 110, 16, 1, K.metal) + path("M20 22 L8 38 L20 38 Z", K.metal) + rect(130, 20, 12, 20, 2, K.metalDark);
  s += path("M142 18 L240 14 Q256 29 240 44 L142 42 Z", K.wood);
  return { w: 262, h: 56, svg: s, parts: { edge: [8, 38, "l"], blade: [70, 22, "l"], ferrule: [136, 42, "r"], handle: [248, 30, "r"] } };
}

function tinSnips() {
  let s = path("M112 50 L252 16 Q260 18 258 26 L120 64 Z", K.metal) + path("M112 62 L252 96 Q260 94 258 86 L120 48 Z", K.metal);
  s += path("M180 34 L252 16 Q260 18 258 26 L184 46 Z", K.grip) + path("M180 78 L252 96 Q260 94 258 86 L184 66 Z", K.grip);
  s += path("M12 50 L104 44 L108 55 L12 56 Z", K.metal) + path("M12 58 L108 57 L104 68 L12 62 Z", K.metal) + circ(112, 56, 7, K.metalDark);
  return { w: 264, h: 112, svg: s, parts: { jaws: [14, 53, "l"], pivot: [112, 63, "l"], handles: [240, 98, "r"] } };
}

function benchVice() {
  let s = rect(10, 120, 280, 24, 2, K.wood);
  s += rect(40, 84, 160, 10, 2, K.metal) + line(50, 62, 50, 116, 3) + circ(50, 60, 4, "#000") + circ(50, 118, 4, "#000");
  s += rect(150, 56, 40, 64, 3, K.metalDark) + rect(80, 56, 40, 64, 3, K.metalDark) + line(120, 58, 120, 80, 1) + line(150, 58, 150, 80, 1);
  return { w: 300, h: 152, svg: s, parts: { handle: [50, 62, "l"], movable_jaw: [80, 100, "l"], fixed_jaw: [190, 70, "r"], screw: [200, 89, "r"], bench: [290, 136, "r"] } };
}

function gClamp() {
  let s = bar("M150 30 L60 30 Q30 30 30 60 L30 160 Q30 190 60 190 L150 190", 16, K.metalDark);
  s += rect(136, 10, 8, 140, 1, K.metal) + rect(110, 6, 60, 8, 3, K.metal) + rect(126, 148, 28, 8, 2, K.metal);
  for (let y = 40; y < 140; y += 6) s += line(136, y, 144, y + 3, 0.6);
  return { w: 200, h: 206, svg: s, parts: { frame: [22, 110, "l"], handle: [170, 10, "r"], screw: [144, 100, "r"], pad: [154, 152, "r"] } };
}

function ballPeinHammer() {
  let s = rect(60, 50, 170, 15, 7, K.wood) + circ(53, 32, 12, K.metalDark);
  s += path("M44 104 L64 104 L64 86 L60 80 L60 40 L46 40 L46 80 L44 86 Z", K.metalDark);
  return { w: 236, h: 110, svg: s, parts: { pein: [41, 30, "l"], face: [44, 100, "l"], handle: [190, 65, "r"] } };
}

function mallet() {
  let s = rect(76, 52, 150, 14, 6, K.wood) + rect(20, 18, 56, 84, 6, K === COLOR ? "#c98d4e" : "#fff");
  return { w: 236, h: 110, svg: s, parts: { head: [20, 50, "l"], face: [48, 102, "l"], handle: [200, 66, "r"] } };
}

function spanner() {
  let s = rect(50, 32, 180, 16, 8, K.metal) + circ(40, 40, 22, K.metal) + circ(242, 40, 22, K.metal);
  s += rect(10, 32, 32, 16, 0, "#fff", 'stroke="none"') + path("M18 32 L42 32 L42 48 L18 48", "none", 'stroke-width="1.6"');
  s += rect(240, 32, 32, 16, 0, "#fff", 'stroke="none"') + path("M264 32 L240 32 L240 48 L264 48", "none", 'stroke-width="1.6"');
  s += text(118, 41, "13", "middle", 'font-size="9"') + text(166, 41, "17", "middle", 'font-size="9"');
  return { w: 280, h: 80, svg: s, parts: { jaws: [20, 32, "l"], shank: [140, 48, "r"] } };
}

// ---------------- catalogue ----------------

// ---------------- batch D: technical drawing (Pre-Technical Studies) ----------------
const L4 = (x1, y1, x2, y2, w, dash = "") =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#000" stroke-width="${w}" stroke-linecap="butt"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
function lineTypes() {
  let s = L4(10, 20, 290, 20, 4) + L4(10, 55, 290, 55, 1.2) + L4(10, 90, 290, 90, 1.4, "12 6") + L4(10, 125, 290, 125, 1.2, "24 5 3 5");
  return { w: 300, h: 145, svg: s, parts: { thick: [290, 20, "r"], thin: [290, 55, "r"], dashed: [290, 90, "r"], chain: [290, 125, "r"] } };
}
const drawSymbol = (inner) => () => ({ w: 60, h: 60, svg: inner, parts: {} });
const SYM_W = 'stroke="#000" stroke-width="3" fill="none" stroke-linecap="round"';
const SYMBOLS = {
  sym_diameter: ["Diameter symbol", `<circle cx="30" cy="30" r="15" ${SYM_W}/><line x1="16" y1="46" x2="44" y2="14" ${SYM_W}/>`],
  sym_centre_line: ["Centre line symbol", `<path d="M42 19 A15 15 0 1 0 42 41" ${SYM_W}/><path d="M28 12 L28 47 L44 47" ${SYM_W}/>`],
  sym_radius: ["Radius symbol (R)", `<text x="30" y="31" text-anchor="middle" dominant-baseline="middle" font-size="36" font-weight="bold">R</text>`],
  sym_perpendicular: ["Perpendicular symbol", `<path d="M30 12 L30 46 M12 46 L48 46" ${SYM_W}/>`],
  sym_square: ["Square symbol", `<rect x="17" y="17" width="26" height="26" ${SYM_W}/>`],
};
function shadeTile(kind) {
  return () => {
    let s = "";
    const x0 = 8, y0 = 8, W = 74;
    if (kind === "hatching" || kind === "cross_hatching") {
      for (let k = -W; k < W; k += 8) s += `<line x1="${x0 + Math.max(0, k)}" y1="${y0 + Math.max(0, -k)}" x2="${x0 + Math.min(W, W + k)}" y2="${y0 + Math.min(W, W - k)}" stroke="#000" stroke-width="1"/>`;
      if (kind === "cross_hatching") for (let k = -W; k < W; k += 8) s += `<line x1="${x0 + W - Math.max(0, k)}" y1="${y0 + Math.max(0, -k)}" x2="${x0 + W - Math.min(W, W + k)}" y2="${y0 + Math.min(W, W - k)}" stroke="#000" stroke-width="1"/>`;
    } else if (kind === "stippling") {
      let seed = 7;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 260; i++) { const x = x0 + 2 + rnd() * (W - 4), y = y0 + 2 + rnd() * (W - 4); if (rnd() < (x - x0) / W + 0.15) s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.1" fill="#000"/>`; }
    } else {
      for (let i = 0; i < 18; i++) { const g = Math.round(60 + (i / 17) * 190); s += `<rect x="${r1(x0 + (i * W) / 18)}" y="${y0}" width="${r1(W / 18 + 0.6)}" height="${W}" fill="rgb(${g},${g},${g})"/>`; }
    }
    return { w: 90, h: 90, svg: s + rect(x0, y0, W, W, 0, "none", 'stroke-width="1.6"'), parts: {} };
  };
}
const arrowHead = (x, y, dir) => { // dir: "l", "r", "u", "d": the way the point faces
  const d = { l: [[x, y], [x + 9, y - 3.2], [x + 9, y + 3.2]], r: [[x, y], [x - 9, y - 3.2], [x - 9, y + 3.2]], u: [[x, y], [x - 3.2, y + 9], [x + 3.2, y + 9]], d: [[x, y], [x - 3.2, y - 9], [x + 3.2, y - 9]] }[dir];
  return `<path d="${poly(d)}" fill="#000"/>`;
};
function dimensionParts() {
  let s = rect(40, 20, 200, 90, 0, "#fff", 'stroke-width="3"');
  s += L4(40, 114, 40, 160, 1) + L4(240, 114, 240, 160, 1) + L4(40, 148, 240, 148, 1) + arrowHead(40, 148, "l") + arrowHead(240, 148, "r");
  s += text(140, 140, "60", "middle", 'font-size="14"');
  return { w: 280, h: 172, svg: s, parts: { outline: [40, 50, "l"], extension_line: [240, 124, "r"], dimension_line: [90, 148, "l"], arrowhead: [44, 148, "l"], dimension: [150, 140, "r"] } };
}

// ---------------- batch D: diffusion and osmosis (Science 8, 2.2) ----------------
function diffusionSetup() {
  const b = beaker({ liquid: true, level: 0.75 });
  const purple = K === COLOR ? "#9b59b6" : "#555";
  let s = b.svg;
  for (const [cx, cy, r, op] of [[60, 120, 36, 0.18], [60, 127, 24, 0.28], [60, 133, 13, 0.45]]) s += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.55}" fill="${purple}" fill-opacity="${op}"/>`;
  s += `<path d="M55 138 L60 133 L66 137 L62 140 Z" fill="${K === COLOR ? "#4a1a6b" : "#000"}"/>`;
  return { w: b.w, h: b.h, svg: s, parts: { water: [100, 80, "r"], colour: [28, 118, "l"], crystal: [64, 137, "r"], beaker: [12, 20, "l"] } };
}
function osmosisVisking() {
  const b = place(beaker({ liquid: true, level: 0.7 }), 0, 90);
  let s = b.svg;
  const sugar = K === COLOR ? "#f7e38a" : "#9a9a9a";
  s += rect(56, 8, 8, 172, 2, "#fff") + shade("M58 40 L62 40 L62 178 L58 178 Z", sugar);
  s += L4(50, 40, 70, 40, 1.2) + `<path d="M74 56 L74 44" stroke="${K.arrow}" stroke-width="2"/>` + `<path d="M74 40 L70 47 L78 47 Z" fill="${K.arrow}"/>`;
  s += path("M52 178 C32 183 34 222 60 225 C86 222 88 183 68 178 Z", sugar, 'stroke-width="1.6"');
  s += L4(53, 178, 67, 178, 2.4);
  return { w: 120, h: 252, svg: s, parts: { capillary_tube: [64, 20, "r"], level: [50, 40, "l"], thread: [53, 178, "l"], visking_tubing: [85, 200, "r"], sugar_solution: [50, 205, "l"], water: [100, 168, "r"], beaker: [12, 105, "l"] } };
}
function potatoOsmometer() {
  const sugar = K === COLOR ? "#f7e38a" : "#9a9a9a", potato = K === COLOR ? "#f3e2b3" : "#fff";
  let s = path("M10 120 L10 150 L190 150 L190 120", "#fff") + shade("M12 128 L188 128 L188 148 L12 148 Z", K.liquid) + line(12, 128, 188, 128, 1.1);
  s += path("M60 60 L140 60 L140 146 L60 146 Z", potato) + path("M78 60 L78 118 L122 118 L122 60", "#fff") + shade("M80 76 L120 76 L120 116 L80 116 Z", sugar) + line(80, 76, 120, 76, 1.1);
  s += line(132, 76, 150, 66, 1.6) + circ(152, 65, 3, "#000");
  return { w: 200, h: 160, svg: s, parts: { pin: [152, 65, "r"], sugar_solution: [100, 98, "l"], potato: [140, 130, "r"], water: [20, 138, "l"], dish: [190, 140, "r"] } };
}

// ---------------- batch D: farm structures (samples, not offered to the AI yet) ----------------
function retentionDitch() {
  const soil = K === COLOR ? "#c9a56b" : "#fff";
  let s = path("M0 40 L120 90 L128 112 L168 112 L176 96 L196 92 L210 104 L320 150 L320 180 L0 180 Z", soil);
  s += shade("M126 104 L170 104 L168 112 L128 112 Z", K.liquid) + line(126, 104, 170, 104, 1.1);
  for (const [x, y] of [[30, 40], [70, 57]]) s += `<path d="M${x} ${y} l26 11" stroke="${K.arrow}" stroke-width="2" fill="none"/><path d="M${x + 30} ${y + 12.6} l-8 0.4 l3 -6 Z" fill="${K.arrow}"/>`;
  s += path("M250 125 l0 -22 M250 112 q-8 -4 -10 -12 M250 108 q8 -4 10 -12", "none", `stroke="${K === COLOR ? "#2e8b57" : "#000"}"`);
  return { w: 320, h: 180, svg: s, parts: { runoff: [44, 46, "l"], ditch: [140, 112, "l"], water: [130, 106, "l"], ridge: [196, 92, "r"], crop: [260, 100, "r"] } };
}
function zaiPit() {
  const soil = K === COLOR ? "#c9a56b" : "#fff", manure = K === COLOR ? "#6b4b2a" : "#9a9a9a";
  let s = path("M0 60 L90 60 L100 120 L180 120 L190 60 L220 52 L250 60 L300 60 L300 170 L0 170 Z", soil);
  s += shade("M98 106 L182 106 L180 120 L100 120 Z", manure);
  s += path("M140 106 l0 -40 M140 90 q-12 -6 -16 -18 M140 84 q12 -6 16 -18", "none", `stroke="${K === COLOR ? "#2e8b57" : "#000"}" stroke-width="2.2"`);
  s += `<path d="M20 48 l50 0" stroke="${K.arrow}" stroke-width="2"/><path d="M76 48 l-8 -4 l0 8 Z" fill="${K.arrow}"/>`;
  return { w: 300, h: 170, svg: s, parts: { runoff: [30, 48, "l"], pit: [100, 120, "l"], manure: [180, 113, "r"], crop: [156, 66, "r"], soil_ridge: [220, 52, "r"] } };
}
function suspendedGarden() {
  let s = rect(20, 20, 12, 230, 0, K.wood) + rect(228, 20, 12, 230, 0, K.wood) + rect(14, 14, 232, 14, 0, K.wood);
  const green = K === COLOR ? "#2e8b57" : "#000", sack = K === COLOR ? "#e9dcc0" : "#fff";
  for (const [x, top, len] of [[70, 28, 40], [130, 28, 80], [190, 28, 40]]) {
    s += line(x, top, x, top + len, 1.2);
    const y = top + len;
    s += path(`M${x - 22} ${y} L${x + 22} ${y} L${x + 18} ${y + 44} L${x - 18} ${y + 44} Z`, sack);
    s += path(`M${x} ${y} l0 -12 M${x} ${y - 6} q-8 -3 -11 -10 M${x} ${y - 6} q8 -3 11 -10`, "none", `stroke="${green}" stroke-width="2"`);
  }
  s += line(0, 250, 260, 250, 1.6);
  return { w: 260, h: 256, svg: s, parts: { crossbar: [246, 20, "r"], post: [20, 200, "l"], wire: [70, 50, "l"], container: [212, 108, "r"], crop: [130, 96, "r"] } };
}
function poultryFold() {
  const roof = K === COLOR ? "#9aa4b1" : "#d6d6d6";
  let s = path("M30 160 L150 40 L270 160 Z", "#fff");
  s += path("M30 160 L90 100 L90 160 Z", roof);
  for (let x = 100; x < 260; x += 12) { const yTop = x <= 150 ? 160 - (x - 30) : 160 - (270 - x); s += line(x, Math.max(yTop, 40), x, 160, 0.8); }
  for (let y = 70; y < 160; y += 12) { const x1 = Math.max(90, 30 + (160 - y)), x2 = 270 - (160 - y); s += line(x1, y, x2, y, 0.8); }
  s += path("M150 40 L30 160 L270 160 Z", "none", 'stroke-width="2.4"') + line(90, 100, 90, 160, 2);
  s += rect(48, 130, 22, 30, 0, "#fff");
  s += bar("M10 160 L30 160", 6, K.wood) + bar("M270 160 L290 160", 6, K.wood);
  return { w: 300, h: 172, svg: s, parts: { shelter: [44, 120, "l"], door: [58, 145, "l"], wire_mesh: [220, 120, "r"], frame: [150, 40, "r"], handles: [288, 160, "r"] } };
}
function sunDryer() {
  const plastic = K === COLOR ? "#e4f3fd" : "#fff";
  let s = rect(30, 150, 8, 60, 0, K.wood) + rect(242, 150, 8, 60, 0, K.wood);
  s += path("M20 80 L260 50 L260 150 L20 150 Z", K.wood);
  s += path("M20 80 L260 50 L256 62 L24 90 Z", plastic);
  for (const y of [105, 128]) { s += line(30, y, 250, y, 1.4); for (let x = 36; x < 250; x += 8) s += line(x, y - 2, x, y + 2, 0.6); }
  s += rect(28, 138, 40, 8, 0, "#000") + rect(212, 62, 40, 8, 0, "#000");
  s += `<path d="M14 160 C-6 130 30 120 40 142" stroke="${K.arrow}" stroke-width="2" fill="none"/><path d="M268 58 l14 -10" stroke="${K.arrow}" stroke-width="2"/><path d="M286 45 l-9 1 l4 6 Z" fill="${K.arrow}"/>`;
  return { w: 290, h: 214, svg: s, parts: { cover: [60, 79, "l"], tray: [252, 105, "r"], air_inlet: [28, 142, "l"], air_outlet: [252, 66, "r"], legs: [34, 200, "l"] } };
}
function roofCatchment() {
  const roof = K === COLOR ? "#9aa4b1" : "#fff", tank = K === COLOR ? "#4d7fa8" : "#fff";
  let s = path("M10 70 L110 20 L180 70 Z", roof) + rect(25, 70, 140, 100, 0, "#fff") + rect(80, 120, 30, 50, 0, "#fff");
  s += path("M176 68 L200 68 L200 78 L176 78 Z", K.metalDark) + tube([[196, 76], [196, 98], [230, 98], [230, 110]], 8);
  s += path("M210 110 L270 110 L270 190 L210 190 Z", tank) + rect(204, 190, 72, 14, 0, "#fff");
  s += rect(270, 176, 12, 5, 0, K.metalDark) + line(0, 204, 300, 204, 1.6);
  return { w: 300, h: 210, svg: s, parts: { roof: [60, 45, "l"], gutter: [200, 68, "r"], downpipe: [216, 98, "r"], tank: [270, 140, "r"], tap: [282, 178, "r"], base: [210, 198, "l"] } };
}

// ---------------- batch E: particles, liquid pressure, rusting (Science 8 and 9) ----------------
const particles = (state) => () => {
  const fill = K === COLOR ? "#4d7fa8" : "#9a9a9a";
  const dot = (x, y) => circ(x, y, 6.5, fill, 'stroke-width="1.2"');
  let s = rect(4, 4, 92, 92, 0, "#fff");
  if (state === "solid") for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) s += dot(18 + i * 16, 18 + j * 16);
  if (state === "liquid") {
    const J = [1, -1, 1, 0, -1, 1, 0, -1, 1, 0, -1, 1, 0, -1];
    let n = 0;
    for (const [y, count, x0] of [[82, 5, 18], [67, 5, 22], [52, 4, 26]])
      for (let i = 0; i < count; i++, n++) s += dot(x0 + i * 15.5 + J[n % J.length], y + J[(n + 5) % J.length]);
  }
  if (state === "gas")
    for (const [x, y, deg] of [[22, 22, 20], [70, 20, 140], [46, 50, 260], [18, 76, 300], [78, 64, 200], [54, 84, 40]]) {
      s += dot(x, y);
      const a = (deg * Math.PI) / 180, c = Math.cos(a), d = Math.sin(a);
      const x1 = x + 9 * c, y1 = y + 9 * d, x2 = x + 19 * c, y2 = y + 19 * d;
      s += line(x1, y1, x2, y2, 1.2) + `<path d="${poly([[x2 + 3 * c, y2 + 3 * d], [x2 - 3 * d, y2 + 3 * c], [x2 + 3 * d, y2 - 3 * c]])}" fill="#000"/>`;
    }
  return { w: 100, h: 100, svg: s, parts: {} };
};
function liquidPressure() {
  const jet = K === COLOR ? "#2f7fc1" : "#000";
  let s = shade("M42 40 L108 40 L108 208 L42 208 Z", K.liquid) + line(42, 40, 108, 40, 1.1);
  s += path("M40 14 L40 210 L110 210 L110 14", "none", 'stroke-width="2.4"');
  for (const y of [75, 120, 165]) {
    const x = 2 * Math.sqrt((y - 40) * 44); // faster water from deeper holes
    s += `<path d="M110 ${y} Q${r1(110 + x / 2)} ${y} ${r1(110 + x)} ${y + 44}" fill="none" stroke="${jet}" stroke-width="2.2"/>`;
    s += circ(110 + x * 1.08, y + 56, 1.8, jet, 'stroke="none"') + circ(110 + x * 1.14, y + 68, 1.6, jet, 'stroke="none"');
  }
  s += line(10, 212, 290, 212, 1.6);
  return { w: 290, h: 220, svg: s, parts: { water_level: [108, 40, "r"], hole: [111, 72, "r"], jet_lowest: [184, 176, "r"], water: [50, 100, "l"], can: [40, 190, "l"] } };
}
const nail = (cx, y1, y2) => rect(cx - 1.6, y1, 3.2, y2 - y1 - 5, 0, K.metalDark, 'stroke-width="1.2"') + rect(cx - 5, y1 - 3, 10, 3, 0, K.metalDark, 'stroke-width="1.2"') +
  path(`M${cx - 1.6} ${y2 - 5} L${cx + 1.6} ${y2 - 5} L${cx} ${y2} Z`, K.metalDark, 'stroke-width="1.2"');
const rustTube = (kind) => () => {
  const t = place(testTube({ liquid: kind !== "dry", level: 0.6 }), 0, 14);
  let s = t.svg;
  if (kind === "tap") return { w: 50, h: 172, svg: s + nail(25, 62, 150), parts: { nail: [24, 75, "l"], water: [32, 130, "r"], test_tube: [35, 45, "r"] } };
  if (kind === "oil") {
    s += shade("M16 84 L34 84 L34 96 L16 96 Z", K === COLOR ? "#f2c94c" : "#9a9a9a") + line(16, 84, 34, 84, 1.2);
    return { w: 50, h: 172, svg: s + nail(25, 110, 154), parts: { oil: [32, 90, "r"], boiled_water: [18, 120, "l"], nail: [26, 135, "r"] } };
  }
  for (const [x, y] of [[19, 134], [25, 133], [31, 135], [22, 140], [28, 141], [19, 146], [25, 147], [31, 146], [22, 153], [28, 153], [25, 158]]) s += circ(x, y, 2.6, "#fff", 'stroke-width="1"');
  s += path("M15.8 130 L15.8 118 q3 -5 6 -1 q3 -5 6 -1 q3 -5 6.4 0 L34.2 130 Z", "#fff", 'stroke-width="1.2"');
  s += nail(25, 76, 115) + rect(13, 8, 24, 20, 2, K.cork);
  return { w: 50, h: 172, svg: s, parts: { cork: [36, 18, "r"], nail: [24, 92, "l"], cotton_wool: [33, 122, "r"], calcium_chloride: [20, 148, "l"] } };
};

// ---------------- batch E: farm structures (Agriculture 7 to 9) ----------------
const SOIL = () => (K === COLOR ? "#c9a56b" : "#fff");
const GREEN = () => (K === COLOR ? "#2e8b57" : "#000");
const plant = (x, y, h = 16) => path(`M${x} ${y} l0 -${h} M${x} ${y - h * 0.55} q-7 -3 -9 -10 M${x} ${y - h * 0.55} q7 -3 9 -10`, "none", `stroke="${GREEN()}" stroke-width="2"`);
function terraces() {
  let s = path("M0 30 L70 32 L80 70 L150 72 L160 110 L230 112 L240 150 L320 152 L320 190 L0 190 Z", SOIL());
  for (const [x1, y1, x2, y2] of [[70, 32, 80, 70], [150, 72, 160, 110], [230, 112, 240, 150]])
    for (let t = 0.15; t < 1; t += 0.22) { const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; s += path(`M${r1(x)} ${r1(y)} l-6 -3 M${r1(x)} ${r1(y)} l-6 2`, "none", `stroke="${GREEN()}" stroke-width="1.6"`); }
  for (const [x, y] of [[30, 31], [110, 71], [190, 111], [280, 151]]) s += plant(x, y);
  s += `<line x1="0" y1="30" x2="320" y2="180" stroke="#000" stroke-width="1.2" stroke-dasharray="7 5"/>`;
  return { w: 320, h: 190, svg: s, parts: { bench: [46, 31, "l"], riser: [155, 90, "r"], grass: [76, 52, "l"], crop: [288, 140, "r"], original_slope: [300, 170.6, "r"] } };
}
function sackGarden() {
  const stone = K === COLOR ? "#9aa4b1" : "#d6d6d6";
  let s = path("M50 40 Q38 125 50 210 L170 210 Q182 125 170 40 Z", SOIL());
  s += path("M50 40 Q38 125 50 210 L170 210 Q182 125 170 40", "none", 'stroke-width="3"');
  s += rect(95, 44, 30, 164, 0, "#fff", 'stroke-width="1"');
  for (let y = 52; y < 205; y += 10) for (let x = 101; x < 122; x += 9) s += circ(x + ((y / 10) % 2 ? 3 : 0), y, 4.2, stone, 'stroke-width="1"');
  for (const x of [72, 148]) s += plant(x, 40, 20);
  for (const y of [95, 155]) {
    s += path(`M45 ${y} q-10 0 -14 -14 M45 ${y} q-12 2 -18 -4`, "none", `stroke="${GREEN()}" stroke-width="2"`);
    s += path(`M175 ${y} q10 0 14 -14 M175 ${y} q12 2 18 -4`, "none", `stroke="${GREEN()}" stroke-width="2"`);
  }
  s += line(10, 210, 210, 210, 1.6) + text(110, 226, "(cut open to show the inside)", "middle", 'font-size="11"');
  return { w: 220, h: 232, svg: s, parts: { crop_top: [150, 24, "r"], side_crop: [30, 82, "l"], stones: [112, 120, "r"], soil: [70, 180, "l"], sack: [172, 195, "r"] } };
}
function poultryFeeder() {
  let s = rect(40, 100, 10, 34, 0, K.wood) + rect(210, 100, 10, 34, 0, K.wood);
  s += path("M30 58 L230 58 L222 102 L38 102 Z", K.wood);
  s += line(30, 40, 30, 58, 2.4) + line(230, 40, 230, 58, 2.4);
  s += rect(22, 36, 216, 8, 4, K === COLOR ? "#9aa4b1" : "#fff") + circ(30, 40, 2.2, "#000") + circ(230, 40, 2.2, "#000");
  s += line(0, 134, 260, 134, 1.6);
  return { w: 260, h: 140, svg: s, parts: { reel: [238, 40, "r"], trough: [32, 80, "l"], legs: [220, 124, "r"] } };
}
function poultryWaterer() {
  const jar = K === COLOR ? "#e4f3fd" : "#fff";
  let s = path("M20 146 L28 170 L152 170 L160 146", "#fff");
  s += shade("M24 156 L156 156 L152 168 L28 168 Z", K.liquid) + line(24, 156, 156, 156, 1.1);
  s += path("M45 158 L45 60 Q45 40 65 40 L115 40 Q135 40 135 60 L135 158", jar);
  s += shade("M47 64 L133 64 L133 156 L47 156 Z", K.liquid) + line(47, 64, 133, 64, 1.1);
  s += path("M45 158 L45 60 Q45 40 65 40 L115 40 Q135 40 135 60 L135 158", "none", 'stroke-width="2"');
  s += rect(43, 158, 8, 4, 0, "#000") + rect(129, 158, 8, 4, 0, "#000");
  return { w: 180, h: 176, svg: s, parts: { air_space: [120, 52, "r"], container: [135, 90, "r"], water: [60, 110, "l"], drinking_trough: [158, 150, "r"] } };
}
function boxBaler() {
  const hay = K === COLOR ? "#d9c26b" : "#000";
  let s = path("M240 70 L270 45 L270 145 L240 170 Z", K.wood) + path("M40 70 L70 45 L270 45 L240 70 Z", "#fff");
  for (let x = 50; x < 262; x += 9) s += path(`M${x} 66 q4 -18 ${x % 2 ? 8 : -4} -30 M${x + 3} 62 q6 -12 12 -24`, "none", `stroke="${hay}" stroke-width="1.1"`);
  s += rect(40, 70, 200, 100, 0, K.wood);
  for (const x of [110, 180]) s += path(`M${x} 170 L${x} 70 L${x + 30} 28 M${x + 30} 28 l-6 -6 M${x + 30} 28 l7 -3`, "none", 'stroke-width="1.6"');
  s += line(0, 170, 290, 170, 1.6);
  return { w: 290, h: 176, svg: s, parts: { hay: [210, 40, "r"], twine: [110, 130, "l"], box: [255, 120, "r"] } };
}
function granary() {
  const thatch = K === COLOR ? "#c8a24a" : "#fff";
  let s = "";
  for (const x of [60, 180]) s += rect(x - 5, 168, 10, 72, 0, K.wood);
  for (const x of [60, 180]) s += path(`M${x - 20} 204 L${x + 20} 204 L${x} 190 Z`, K === COLOR ? "#9aa4b1" : "#fff");
  s += rect(40, 160, 160, 10, 0, K.wood) + rect(50, 82, 140, 78, 0, K.wood) + rect(100, 104, 40, 52, 0, "#fff");
  s += path("M28 88 L120 22 L212 88 Z", thatch);
  for (let x = 44; x < 200; x += 12) s += line(x, 84, 120 + (x - 120) * 0.25, 40, 0.8);
  s += line(10, 240, 230, 240, 1.6);
  return { w: 240, h: 244, svg: s, parts: { roof: [190, 72, "r"], walls: [52, 120, "l"], door: [138, 130, "r"], floor: [40, 165, "l"], rat_guard: [200, 204, "r"], stilts: [55, 226, "l"] } };
}

const sign = (id) => () => ({ w: 120, h: 120, svg: SIGNS[id][1](), parts: {} });
export const PICTURES = {
  beaker: { name: "Beaker", group: "apparatus", draw: beaker, parts: { spout: "Spout (lip)", marks: "Graduation marks", liquid: "Liquid", base: "Flat base" } },
  conical_flask: { name: "Conical flask", group: "apparatus", draw: conicalFlask, parts: { mouth: "Mouth", neck: "Neck", body: "Body", liquid: "Liquid" } },
  test_tube: { name: "Test tube", group: "apparatus", draw: testTube, parts: { mouth: "Mouth", liquid: "Liquid", bottom: "Round bottom" } },
  test_tube_rack: { name: "Test-tube rack", group: "apparatus", draw: testTubeRack, parts: { test_tube: "Test tube", rack: "Rack" } },
  test_tube_holder: { name: "Test-tube holder", group: "apparatus", draw: testTubeHolder, parts: { jaws: "Jaws", handle: "Handle" } },
  bunsen_burner: { name: "Bunsen burner", group: "apparatus", draw: bunsenBurner, parts: { barrel: "Barrel (chimney)", collar: "Collar", air_hole: "Air hole", base: "Base", gas_inlet: "Gas inlet", flame: "Flame", inner_cone: "Inner cone (unburnt gas)" } },
  tripod_gauze: { name: "Tripod stand and wire gauze", group: "apparatus", draw: tripodGauze, parts: { gauze: "Wire gauze", tripod: "Tripod stand" } },
  filter_funnel: { name: "Filter funnel", group: "apparatus", draw: filterFunnel, parts: { cone: "Funnel", stem: "Stem", filter_paper: "Filter paper" } },
  measuring_cylinder: { name: "Measuring cylinder", group: "apparatus", draw: measuringCylinder, parts: { spout: "Spout", scale: "Scale (graduations)", meniscus: "Meniscus", base: "Base" } },
  thermometer: { name: "Thermometer", group: "apparatus", draw: thermometer, parts: { bulb: "Bulb", thread: "Liquid thread", stem: "Glass stem", scale: "Scale" } },
  evaporating_dish: { name: "Evaporating dish", group: "apparatus", draw: evaporatingDish, parts: { dish: "Evaporating dish", liquid: "Solution" } },
  dropper: { name: "Dropper", group: "apparatus", draw: dropper, parts: { teat: "Rubber teat", tube: "Glass tube", tip: "Tip" } },
  spatula: { name: "Spatula", group: "apparatus", draw: spatula, parts: { blade: "Flat end", handle: "Handle", spoon: "Spoon end" } },
  filtration: { name: "Filtration", group: "setups", draw: filtration, parts: { funnel: "Filter funnel", filter_paper: "Filter paper", mixture: "Mixture", residue: "Residue", filtrate: "Filtrate", flask: "Conical flask" } },
  evaporation: { name: "Evaporation", group: "setups", draw: evaporation, parts: { steam: "Steam (water vapour)", dish: "Evaporating dish", solution: "Solution", gauze: "Wire gauze", tripod: "Tripod stand", flame: "Flame", burner: "Bunsen burner" } },
  distillation: { name: "Simple distillation", group: "setups", draw: distillation, parts: { thermometer: "Thermometer", flask: "Distillation flask", mixture: "Mixture", boiling_chips: "Boiling chips", condenser: "Liebig condenser", water_in: "Water in", water_out: "Water out", distillate: "Distillate", receiver: "Receiver (conical flask)", gauze: "Wire gauze", burner: "Bunsen burner" } },
  heating_test_tube: { name: "Heating a liquid in a test tube", group: "setups", draw: heatingTestTube, parts: { test_tube: "Test tube", holder: "Test-tube holder", liquid: "Liquid", flame: "Flame", burner: "Bunsen burner" } },
  claw_hammer: { name: "Claw hammer", group: "tools", draw: clawHammer, parts: { face: "Face", head: "Head", claw: "Claw", handle: "Handle" } },
  hand_saw: { name: "Hand saw (panel saw)", group: "tools", draw: handSaw, parts: { blade: "Blade", teeth: "Teeth", handle: "Handle" } },
  hacksaw: { name: "Hacksaw", group: "tools", draw: hacksaw, parts: { frame: "Frame", blade: "Blade", handle: "Handle", wing_nut: "Wing nut" } },
  pliers: { name: "Combination pliers", group: "tools", draw: pliers, parts: { jaws: "Jaws", cutter: "Cutter", joint: "Joint (pivot)", handles: "Insulated handles" } },
  screwdriver: { name: "Screwdriver", group: "tools", draw: screwdriver, parts: { tip: "Tip", shank: "Shank (blade)", handle: "Handle" } },
  tape_measure: { name: "Tape measure", group: "tools", draw: tapeMeasure, parts: { case: "Case", lock: "Lock button", tape: "Tape (blade)", hook: "Hook" } },
  retort_stand: { name: "Retort stand and clamp", group: "apparatus", draw: retortStand, parts: { base: "Base", rod: "Rod (stand)", boss: "Boss head", clamp: "Clamp" } },
  round_bottom_flask: { name: "Round-bottomed flask", group: "apparatus", draw: roundBottomFlask, parts: { neck: "Neck", body: "Round bottom", liquid: "Liquid" } },
  burette: { name: "Burette", group: "apparatus", draw: burette, parts: { scale: "Scale", meniscus: "Meniscus", tap: "Tap", jet: "Jet" } },
  pipette: { name: "Pipette", group: "apparatus", draw: pipette, parts: { mark: "Graduation mark", stem: "Stem", bulb: "Bulb", tip: "Tip" } },
  gas_jar: { name: "Gas jar with cover", group: "apparatus", draw: gasJar, parts: { cover: "Glass cover", jar: "Gas jar" } },
  hand_lens: { name: "Hand lens (magnifying glass)", group: "apparatus", draw: handLens, parts: { lens: "Lens", frame: "Frame", handle: "Handle" } },
  collecting_gas: { name: "Collecting a gas over water", group: "setups", draw: collectingGas, parts: { flask: "Conical flask", reactants: "Reactants", delivery_tube: "Delivery tube", gas_jar: "Gas jar", gas: "Gas", water: "Water", shelf: "Beehive shelf", trough: "Trough" } },
  chromatography: { name: "Paper chromatography", group: "setups", draw: chromatography, parts: { rod: "Glass rod", paper: "Filter paper", solvent_front: "Solvent front", spots: "Separated dyes", baseline: "Pencil (start) line", solvent: "Solvent", beaker: "Beaker" } },
  bar_magnet: { name: "Bar magnet", group: "physics", draw: barMagnet, parts: { north: "North pole", south: "South pole", field_lines: "Magnetic field lines" } },
  spring_balance: { name: "Spring balance", group: "physics", draw: springBalance, parts: { ring: "Ring", spring: "Spring", pointer: "Pointer", scale: "Scale (newtons)", hook: "Hook" } },
  lever: { name: "Lever", group: "physics", draw: lever, parts: { load: "Load", effort: "Effort", fulcrum: "Fulcrum (pivot)", lever: "Lever (beam)" } },
  pulley: { name: "Single fixed pulley", group: "physics", draw: pulley, parts: { support: "Support", wheel: "Pulley wheel", rope: "Rope", load: "Load", effort: "Effort" } },
  beam_balance: { name: "Beam balance", group: "apparatus", draw: beamBalance, parts: { beam: "Beam", pointer: "Pointer", pivot: "Pivot", pans: "Pans", base: "Base" } },
  electronic_balance: { name: "Electronic balance", group: "apparatus", draw: electronicBalance, parts: { pan: "Pan", display: "Display", tare: "Tare (zero) button", on_off: "On/off button" } },
  ruler: { name: "Ruler (measuring length)", group: "apparatus", draw: ruler, parts: { object: "Object being measured", zero: "Zero mark", scale: "Scale (cm)" } },
  stopwatch: { name: "Stopwatch", group: "apparatus", draw: stopwatch, parts: { start: "Start/stop button", reset: "Reset button", dial: "Dial (seconds)", hand: "Hand" } },
  light_microscope: { name: "Light microscope", group: "apparatus", draw: lightMicroscope, parts: { eyepiece: "Eyepiece lens", body_tube: "Body tube", nosepiece: "Revolving nosepiece", objective: "Objective lens", stage: "Stage", diaphragm: "Diaphragm", mirror: "Mirror", coarse_knob: "Coarse adjustment knob", fine_knob: "Fine adjustment knob", clips: "Stage clips", arm: "Arm", base: "Base" } },
  magnets_pair: { name: "Two bar magnets", group: "physics", draw: magnetsPair, parts: {} },
  fire_triangle: { name: "Fire triangle", group: "signs", draw: fireTriangle, parts: {}, sides: ["Heat", "Oxygen", "Fuel"] },
  fire_extinguisher: { name: "Fire extinguisher", group: "signs", draw: fireExtinguisher, parts: { handle: "Handle (lever)", pin: "Safety pin", gauge: "Pressure gauge", hose: "Hose", nozzle: "Nozzle", cylinder: "Cylinder" } },
  steel_rule: { name: "Steel rule", group: "tools", draw: steelRule, parts: { zero: "Zero end", scale: "Scale (cm and mm)" } },
  callipers: { name: "Outside callipers", group: "tools", draw: callipers, parts: { joint: "Joint", legs: "Legs", tips: "Tips" } },
  divider: { name: "Divider", group: "tools", draw: divider, parts: { handle: "Handle", joint: "Joint", legs: "Legs", points: "Sharp points" } },
  marking_gauge: { name: "Marking gauge", group: "tools", draw: markingGauge, parts: { spur: "Spur (marking pin)", stem: "Stem", stock: "Stock", thumbscrew: "Thumbscrew" } },
  dot_punch: { name: "Dot punch", group: "tools", draw: dotPunch, parts: { point: "Point", grip: "Knurled grip", head: "Head" } },
  scriber: { name: "Scriber", group: "tools", draw: scriber, parts: { point: "Point", grip: "Knurled grip", bent_end: "Bent end" } },
  marking_knife: { name: "Marking knife", group: "tools", draw: markingKnife, parts: { blade: "Blade", handle: "Handle" } },
  drawing_board: { name: "Drawing board and T-square", group: "tools", draw: drawingBoard, parts: { board: "Drawing board", paper: "Drawing paper", head: "T-square head (stock)", blade: "T-square blade" } },
  set_squares: { name: "Set squares", group: "tools", draw: setSquares, parts: { set_45: "45° set square", set_30_60: "30°/60° set square" } },
  compass: { name: "Pair of compasses", group: "tools", draw: compass, parts: { handle: "Handle", hinge: "Hinge", screw: "Adjusting screw", needle: "Needle point", pencil: "Pencil lead" } },
  protractor: { name: "Protractor", group: "tools", draw: protractor, parts: { centre: "Centre mark", scale: "Degree scale", baseline: "Base line" } },
  tenon_saw: { name: "Tenon saw", group: "tools", draw: tenonSaw, parts: { back: "Back (stiffener)", blade: "Blade", teeth: "Teeth", handle: "Handle" } },
  coping_saw: { name: "Coping saw", group: "tools", draw: copingSaw, parts: { frame: "Frame", blade: "Blade", handle: "Handle" } },
  wood_chisel: { name: "Wood chisel", group: "tools", draw: woodChisel, parts: { edge: "Cutting edge", blade: "Blade", ferrule: "Ferrule", handle: "Handle" } },
  tin_snips: { name: "Tin snips", group: "tools", draw: tinSnips, parts: { jaws: "Cutting jaws", pivot: "Pivot", handles: "Handles" } },
  bench_vice: { name: "Bench vice", group: "tools", draw: benchVice, parts: { handle: "Handle (tommy bar)", movable_jaw: "Movable jaw", fixed_jaw: "Fixed jaw", screw: "Screw", bench: "Bench" } },
  g_clamp: { name: "G-clamp", group: "tools", draw: gClamp, parts: { frame: "Frame", handle: "Handle", screw: "Screw", pad: "Swivel pad" } },
  ball_pein_hammer: { name: "Ball-pein hammer", group: "tools", draw: ballPeinHammer, parts: { pein: "Ball pein", face: "Face", handle: "Handle" } },
  mallet: { name: "Mallet", group: "tools", draw: mallet, parts: { head: "Wooden head", face: "Face", handle: "Handle" } },
  spanner: { name: "Open-ended spanner", group: "tools", draw: spanner, parts: { jaws: "Jaws", shank: "Shank" } },
  jembe: { name: "Jembe (hoe)", group: "farm", draw: jembe, parts: { blade: "Blade", eye: "Eye", handle: "Handle" } },
  fork_jembe: { name: "Fork jembe", group: "farm", draw: forkJembe, parts: { prongs: "Prongs", eye: "Eye", handle: "Handle" } },
  panga: { name: "Panga", group: "farm", draw: panga, parts: { blade: "Blade", edge: "Cutting edge", handle: "Handle", rivets: "Rivets" } },
  slasher: { name: "Slasher", group: "farm", draw: slasher, parts: { blade: "Blade", handle: "Handle" } },
  rake: { name: "Rake", group: "farm", draw: rake, parts: { teeth: "Teeth", head: "Head", handle: "Handle" } },
  spade: { name: "Spade", group: "farm", draw: spade, parts: { grip: "Grip", shaft: "Shaft", blade: "Blade" } },
  wheelbarrow: { name: "Wheelbarrow", group: "farm", draw: wheelbarrow, parts: { tray: "Tray", wheel: "Wheel", handles: "Handles", legs: "Legs" } },
  watering_can: { name: "Watering can", group: "farm", draw: wateringCan, parts: { rose: "Rose", spout: "Spout", handle: "Handle", body: "Body (container)" } },
  secateurs: { name: "Secateurs (pruning shears)", group: "farm", draw: secateurs, parts: { blade: "Cutting blade", anvil: "Lower blade", spring: "Spring", handles: "Handles" } },
  try_square: { name: "Try square", group: "tools", draw: trySquare, parts: { stock: "Stock", blade: "Blade", rivets: "Rivets" } },
  line_types: { name: "Types of lines", group: "drawing", draw: lineTypes, parts: { thick: "Thick continuous line", thin: "Thin continuous line", dashed: "Dashed line", chain: "Chain line" } },
  dimension_parts: { name: "Parts of a dimension", group: "drawing", draw: dimensionParts, parts: { outline: "Outline (thick line)", extension_line: "Extension (projection) line", dimension_line: "Dimension line", arrowhead: "Arrowhead", dimension: "Dimension (size)" } },
  shade_hatching: { name: "Hatching", group: "drawing", draw: shadeTile("hatching"), parts: {} },
  shade_cross_hatching: { name: "Cross-hatching", group: "drawing", draw: shadeTile("cross_hatching"), parts: {} },
  shade_stippling: { name: "Stippling", group: "drawing", draw: shadeTile("stippling"), parts: {} },
  shade_blending: { name: "Blending", group: "drawing", draw: shadeTile("blending"), parts: {} },
  diffusion: { name: "Diffusion in water", group: "setups", draw: diffusionSetup, parts: { water: "Water", colour: "Colour spreading", crystal: "Potassium manganate(VII) crystal", beaker: "Beaker" } },
  osmosis_visking: { name: "Osmosis with visking tubing", group: "setups", draw: osmosisVisking, parts: { capillary_tube: "Capillary tube", level: "Starting level", thread: "Thread (tied tight)", visking_tubing: "Visking tubing", sugar_solution: "Sugar solution", water: "Water", beaker: "Beaker" } },
  potato_osmometer: { name: "Potato osmometer", group: "setups", draw: potatoOsmometer, parts: { pin: "Pin (starting level)", sugar_solution: "Sugar solution", potato: "Potato", water: "Water", dish: "Dish" } },
  retention_ditch: { name: "Water retention ditch", group: "structures", draw: retentionDitch, parts: { runoff: "Surface run-off", ditch: "Ditch", water: "Water held", ridge: "Soil ridge", crop: "Crop" } },
  zai_pit: { name: "Zai pit", group: "structures", draw: zaiPit, parts: { runoff: "Surface run-off", pit: "Pit", manure: "Manure and topsoil", crop: "Crop", soil_ridge: "Soil ridge" } },
  suspended_garden: { name: "Framed suspended garden", group: "structures", draw: suspendedGarden, parts: { crossbar: "Crossbar", post: "Post", wire: "Wire or rope", container: "Container (sack)", crop: "Crop" } },
  poultry_fold: { name: "Poultry fold", group: "structures", draw: poultryFold, parts: { shelter: "Shelter (covered part)", door: "Door", wire_mesh: "Wire mesh run", frame: "Frame", handles: "Handles" } },
  sun_dryer: { name: "Homemade sun dryer", group: "structures", draw: sunDryer, parts: { cover: "Clear polythene cover", tray: "Wire mesh tray", air_inlet: "Air inlet", air_outlet: "Air outlet", legs: "Legs" } },
  roof_catchment: { name: "Roof water harvesting", group: "structures", draw: roofCatchment, parts: { roof: "Roof (catchment)", gutter: "Gutter", downpipe: "Down pipe", tank: "Storage tank", tap: "Tap", base: "Raised base" } },
  particles_solid: { name: "Particles in a solid", group: "physics", draw: particles("solid"), parts: {} },
  particles_liquid: { name: "Particles in a liquid", group: "physics", draw: particles("liquid"), parts: {} },
  particles_gas: { name: "Particles in a gas", group: "physics", draw: particles("gas"), parts: {} },
  liquid_pressure: { name: "Pressure increases with depth", group: "physics", draw: liquidPressure, parts: { water_level: "Water level", hole: "Hole", jet_lowest: "Water jet from the lowest hole", water: "Water", can: "Tall tin" } },
  rust_tap_water: { name: "Nail in tap water (water and air)", group: "setups", draw: rustTube("tap"), parts: { nail: "Iron nail", water: "Tap water", test_tube: "Test tube" } },
  rust_oil: { name: "Nail in boiled water under oil (no air)", group: "setups", draw: rustTube("oil"), parts: { oil: "Layer of oil", boiled_water: "Boiled water", nail: "Iron nail" } },
  rust_dry: { name: "Nail in dry air", group: "setups", draw: rustTube("dry"), parts: { cork: "Cork", nail: "Iron nail", cotton_wool: "Cotton wool", calcium_chloride: "Anhydrous calcium chloride (drying agent)" } },
  terraces: { name: "Bench terraces", group: "structures", draw: terraces, parts: { bench: "Level bench", riser: "Riser", grass: "Grass on the riser", crop: "Crop", original_slope: "Original slope of the land" } },
  sack_garden: { name: "Multi-storey (sack) garden", group: "structures", draw: sackGarden, parts: { crop_top: "Crop on top", side_crop: "Crop in a side hole", stones: "Column of stones", soil: "Soil and manure", sack: "Sack" } },
  poultry_feeder: { name: "Trough feeder with a reel", group: "structures", draw: poultryFeeder, parts: { reel: "Reel (stops birds standing in the feed)", trough: "Trough", legs: "Legs" } },
  poultry_waterer: { name: "Poultry waterer (fount)", group: "structures", draw: poultryWaterer, parts: { air_space: "Air space", container: "Container turned upside down", water: "Water", drinking_trough: "Drinking trough" } },
  box_baler: { name: "Box baler for hay", group: "structures", draw: boxBaler, parts: { hay: "Hay", twine: "Twine", box: "Wooden box" } },
  granary: { name: "Raised granary (store)", group: "structures", draw: granary, parts: { roof: "Roof", walls: "Walls", door: "Door", floor: "Raised floor", rat_guard: "Rat guard", stilts: "Stilts" } },
};
for (const [id, [name]] of Object.entries(SIGNS)) PICTURES[id] = { name, group: "signs", draw: sign(id), parts: {} };
for (const [id, [name, inner]] of Object.entries(SYMBOLS)) PICTURES[id] = { name, group: "drawing", draw: drawSymbol(inner), parts: {} };

export const PICTURE_GROUPS = { apparatus: "Lab apparatus", setups: "Lab set-ups", physics: "Physics and simple machines", signs: "Safety and hazard signs", tools: "Workshop tools", drawing: "Technical drawing", farm: "Farm tools", structures: "Farm structures" };

// Which part keys a picture actually shows for these options (some parts only appear with a flame, liquid…).
export function pictureParts(fig) {
  const p = PICTURES[fig?.id];
  if (!p) return [];
  let drawn;
  try { drawn = p.draw(fig).parts || {}; } catch { return []; }
  return Object.keys(p.parts).filter((k) => drawn[k]).map((k) => ({ key: k, name: p.parts[k] }));
}

// Finds a part key from what the AI or teacher wrote ("air hole", "Air hole", "air_hole").
function partKey(p, want) {
  const w = String(want ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  if (p.parts[w]) return w;
  for (const [k, name] of Object.entries(p.parts)) {
    const nm = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    if (nm === w || nm.startsWith(w + "_") || nm.split("_").includes(w)) return k;
  }
  return null;
}

// The labels to show: [{key, name, text}] in the order the letters run.
export function pictureLabels(fig) {
  const p = PICTURES[fig?.id];
  const mode = fig?.labels === "letters" || fig?.labels === "names" ? fig.labels : "none";
  if (!p || mode === "none") return [];
  const shown = pictureParts(fig).map((x) => x.key);
  const asked = Array.isArray(fig.parts) && fig.parts.length ? fig.parts.map((x) => partKey(p, x)).filter(Boolean) : shown;
  const keys = [...new Set(asked)].filter((k) => shown.includes(k));
  return keys.map((k, i) => ({ key: k, name: p.parts[k], text: mode === "letters" ? String.fromCharCode(65 + i) : p.parts[k] }));
}

// "A – Barrel (chimney); B – Collar" for the marking scheme.
export function pictureKey(fig) {
  if (fig?.type === "wave" && fig.labels === "letters") return WAVE_PARTS[fig.kind === "longitudinal" ? "longitudinal" : "transverse"].map((x, i) => `${String.fromCharCode(65 + i)} – ${x}`).join("; ");
  if (fig?.type === "picture" && Array.isArray(fig.items) && fig.labels === "letters")
    return fig.items.map((id, i) => `${String.fromCharCode(65 + i)} – ${PICTURES[id]?.name || id}`).join("; ");
  if (fig?.type === "circuit" && fig.labels === "letters") return circuitParts(fig).map((c, i) => `${String.fromCharCode(65 + i)} – ${COMPONENTS[c.kind].name}`).join("; ");
  if (fig?.type === "picture" && fig.labels === "letters" && PICTURES[fig.id]?.sides) return PICTURES[fig.id].sides.map((x, i) => `${String.fromCharCode(65 + i)} – ${x}`).join("; ");
  if (fig?.type !== "picture" || fig.labels !== "letters") return "";
  return pictureLabels(fig).map((l) => `${l.text} – ${l.name}`).join("; ");
}

// Places labels in a column on each side, spaced out, with a leader line to each part.
function withLabels(item, labels, letters) {
  const charW = letters ? 9 : 7.2;
  const left = [], right = [];
  for (const l of labels) {
    const p = item.parts[l.key];
    if (!p) continue;
    const side = p[2] || (p[0] < item.w / 2 ? "l" : "r");
    (side === "l" ? left : right).push({ ...l, x: p[0], y: p[1] });
  }
  // Wide set-ups are shrunk to fit the page, so their label text is drawn bigger to stay readable;
  // the margins are measured with that bigger text so long names are not cut off.
  const width = (list, k = 1) => (list.length ? Math.max(...list.map((l) => l.text.length)) * charW * k + 34 : 12);
  const k = Math.min(1.5, Math.max(1, (width(left) + item.w + width(right)) / 420));
  const ML = width(left, k), MR = width(right, k), gap = Math.round(20 * k);
  let top = 10, bottom = item.h + 10;
  const spread = (list) => {
    list.sort((a, b) => a.y - b.y);
    let prev = -Infinity;
    for (const l of list) { l.ly = Math.max(l.y, prev + gap); prev = l.ly; }
    const over = list.length ? list[list.length - 1].ly - item.h : 0;
    if (over > 0) for (const l of list) l.ly -= over;
    for (let i = list.length - 2; i >= 0; i--) list[i].ly = Math.min(list[i].ly, list[i + 1].ly - gap);
    for (const l of list) { top = Math.max(top, 10 - l.ly + 0); bottom = Math.max(bottom, l.ly + 10); }
  };
  spread(left); spread(right);
  const oy = Math.max(10, top);
  const W = ML + item.w + MR, H = item.h + oy + Math.max(10, bottom - item.h);
  const big = k > 1 ? ` font-size="${Math.round(13 * k)}"` : "";
  const bold = (letters ? 'font-weight="bold"' : "") + big;
  let s = `<g transform="translate(${r1(ML)} ${r1(oy)})">${item.svg}</g>`;
  for (const l of left) {
    const ex = ML - 8 - (l.text.length > 0 ? 0 : 0);
    s += line(ML + l.x, oy + l.y, ex, oy + l.ly, 1) + text(ex - 4, oy + l.ly, l.text, "end", bold);
  }
  for (const l of right) {
    const ex = ML + item.w + 8;
    s += line(ML + l.x, oy + l.y, ex, oy + l.ly, 1) + text(ex + 4, oy + l.ly, l.text, "start", bold);
  }
  return { w: W, h: H, svg: s };
}

const wrapSvg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;

function itemsRow(fig) {
  const ids = fig.items.filter((id) => PICTURES[id]).slice(0, 6);
  if (!ids.length) return null;
  const mode = fig.labels === "names" ? "names" : fig.labels === "none" ? "none" : "letters";
  const H = 150, MAXW = 600, GAP = 34, rowH = H + (mode === "none" ? 20 : 44);
  // Long tools (panga, rake) may be wider than tall apparatus; rows wrap so the picture stays big on the page.
  const drawn = ids.map((id) => {
    const it = PICTURES[id].draw({ liquid: true, flame: "non-luminous", value: undefined });
    const k = Math.min(1, H / it.h, 230 / it.w);
    return { id, it, k, w: Math.max(it.w * k, mode === "names" ? PICTURES[id].name.length * 6.6 : 30) };
  });
  const rows = [[]];
  let used = 0;
  for (const d of drawn) {
    if (rows.at(-1).length && used + d.w > MAXW) { rows.push([]); used = 0; }
    rows.at(-1).push(d);
    used += d.w + GAP;
  }
  let s = "", W = 0, i = 0;
  rows.forEach((row, r) => {
    let x = 10;
    const top = r * rowH;
    for (const d of row) {
      const dx = x + (d.w - d.it.w * d.k) / 2, dy = top + 10 + (H - d.it.h * d.k);
      s += place(d.it, dx, dy, d.k).svg;
      const cap = mode === "letters" ? String.fromCharCode(65 + i) : mode === "names" ? PICTURES[d.id].name : "";
      s += text(x + d.w / 2, top + H + 30, cap, "middle", mode === "letters" ? 'font-weight="bold"' : "");
      x += d.w + GAP;
      i++;
    }
    W = Math.max(W, x - GAP + 10);
  });
  return wrapSvg(W, rows.length * rowH, s);
}

// opts.color: false draws black and white for photocopying; anything else draws in colour.
export function renderPicture(fig, opts = {}) {
  K = opts.color === false ? BW : COLOR;
  if (Array.isArray(fig.items) && fig.items.length) return itemsRow(fig);
  const p = PICTURES[fig.id];
  if (!p) return null;
  const item = p.draw(fig);
  const labels = pictureLabels(fig);
  const out = labels.length ? withLabels(item, labels, fig.labels === "letters") : { w: item.w + 20, h: item.h + 20, svg: `<g transform="translate(10 10)">${item.svg}</g>` };
  return wrapSvg(out.w, out.h, out.svg);
}

// ---------------- circuits (symbols) ----------------
export const COMPONENTS = {
  cell: { name: "Cell" }, battery: { name: "Battery" }, bulb: { name: "Bulb (lamp)" }, switch: { name: "Switch" },
  resistor: { name: "Resistor" }, ammeter: { name: "Ammeter" }, voltmeter: { name: "Voltmeter" }, fuse: { name: "Fuse" }, motor: { name: "Motor" },
};
const SPAN = 44;
function symbol(kind, cx, cy, open) {
  const sw = 'stroke="#000" stroke-width="1.8" fill="#fff"';
  const ends = (a, b) => line(cx - SPAN / 2, cy, cx - a, cy) + line(cx + b, cy, cx + SPAN / 2, cy);
  switch (kind) {
    case "cell": return ends(4, 4) + line(cx - 4, cy - 16, cx - 4, cy + 16) + `<rect x="${cx + 2}" y="${cy - 9}" width="4" height="18" fill="#000"/>`;
    case "battery": return ends(10, 10) + line(cx - 10, cy - 16, cx - 10, cy + 16) + `<rect x="${cx - 6}" y="${cy - 9}" width="4" height="18" fill="#000"/>` + line(cx + 4, cy - 16, cx + 4, cy + 16) + `<rect x="${cx + 8}" y="${cy - 9}" width="4" height="18" fill="#000"/>` + line(cx - 2, cy, cx + 4, cy, 1.2);
    case "bulb": return ends(12, 12) + `<circle cx="${cx}" cy="${cy}" r="12" ${sw}/>` + line(cx - 8.5, cy - 8.5, cx + 8.5, cy + 8.5, 1.4) + line(cx - 8.5, cy + 8.5, cx + 8.5, cy - 8.5, 1.4);
    case "switch": return ends(14, 14) + `<circle cx="${cx - 12}" cy="${cy}" r="2.6" ${sw}/><circle cx="${cx + 12}" cy="${cy}" r="2.6" ${sw}/>` + (open ? line(cx - 10, cy - 1.5, cx + 12, cy - 14) : line(cx - 10, cy - 1.5, cx + 12, cy - 3));
    case "resistor": return ends(16, 16) + `<rect x="${cx - 16}" y="${cy - 7}" width="32" height="14" ${sw}/>`;
    case "fuse": return ends(16, 16) + `<rect x="${cx - 16}" y="${cy - 6}" width="32" height="12" ${sw}/>` + line(cx - 16, cy, cx + 16, cy, 1.2);
    case "ammeter": case "voltmeter": case "motor":
      return ends(12, 12) + `<circle cx="${cx}" cy="${cy}" r="12" ${sw}/>` + text(cx, cy + 1, kind === "ammeter" ? "A" : kind === "voltmeter" ? "V" : "M", "middle", 'font-weight="bold" font-size="13"');
  }
  return "";
}
const kinds = (list) => (Array.isArray(list) ? list : []).map((k) => String(k).toLowerCase().trim()).filter((k) => COMPONENTS[k]);
function circuitParts(fig) {
  const main = kinds(fig.items).slice(0, 8), branches = (Array.isArray(fig.branches) ? fig.branches : []).map(kinds).filter((b) => b.length).slice(0, 4).map((b) => b.slice(0, 3));
  const list = main.map((kind) => ({ kind }));
  branches.forEach((b) => b.forEach((kind) => list.push({ kind })));
  return list;
}

export function renderCircuit(fig) {
  let main = kinds(fig.items).slice(0, 8);
  const branches = (Array.isArray(fig.branches) ? fig.branches : []).map(kinds).filter((b) => b.length).slice(0, 4).map((b) => b.slice(0, 3));
  if (!main.length && !branches.length) return null;
  const mode = fig.labels === "letters" || fig.labels === "names" ? fig.labels : "none";
  const open = fig.open === true;
  const slot = 70;
  let top = main, bottom = [];
  if (!branches.length && main.length > 3) { top = main.slice(0, Math.ceil(main.length / 2)); bottom = main.slice(Math.ceil(main.length / 2)); }
  const widest = Math.max(top.length, bottom.length, ...branches.map((b) => b.length), 2);
  const W = widest * slot + 40, x0 = 40, x1 = x0 + W, y0 = 40;
  const rows = branches.length ? branches.length : 1;
  const y1 = y0 + rows * 70;
  let s = "", labels = [];
  let n = 0;
  const tag = (kind, cx, cy) => {
    const t = mode === "letters" ? String.fromCharCode(65 + n) : mode === "names" ? COMPONENTS[kind].name : "";
    n++;
    if (t) labels.push(text(cx, cy - 26, t, "middle", mode === "letters" ? 'font-weight="bold"' : 'font-size="11"'));
  };
  const runRow = (list, y) => {
    const step = (x1 - x0) / list.length;
    let x = x0;
    list.forEach((kind) => {
      const cx = x + step / 2;
      s += line(x, y, cx - SPAN / 2, y) + symbol(kind, cx, y, kind === "switch" && open) + line(cx + SPAN / 2, y, x + step, y);
      tag(kind, cx, y);
      x += step;
    });
    if (!list.length) s += line(x0, y, x1, y);
  };
  runRow(top, y0);
  if (branches.length) branches.forEach((b, i) => runRow(b, y0 + (i + 1) * 70));
  else runRow(bottom, y1);
  s += line(x0, y0, x0, y1) + line(x1, y0, x1, y1);
  if (branches.length > 1) for (let i = 1; i <= branches.length; i++) {
    if (i < branches.length) s += `<circle cx="${x0}" cy="${y0 + i * 70}" r="3" fill="#000"/><circle cx="${x1}" cy="${y0 + i * 70}" r="3" fill="#000"/>`;
  }
  if (branches.length === 1) { /* one branch: a simple loop */ }
  return wrapSvg(x1 + 40, y1 + 30, s + labels.join(""));
}

export const CIRCUIT_KINDS = Object.keys(COMPONENTS);
