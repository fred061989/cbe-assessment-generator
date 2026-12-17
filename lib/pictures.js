import { TRACED } from "./tracedPictures.js";
import { DRAWN_LIST } from "./drawnList.js";
import { BASE } from "./base.js";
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

// ---------------- primary school pictures (Grades 1-6): home, farm, environment, music, art and sport ----------------
const KC = (c, bw = "#fff") => (K === COLOR ? c : bw);

// Home and kitchen
function sufuria() {
  let s = path("M30 58 L210 58 L204 150 Q202 160 190 160 L50 160 Q38 160 36 150 Z", K.metal);
  s += rect(22, 50, 196, 12, 6, K.metalDark);
  s += line(36, 140, 204, 140, 1);
  return { w: 240, h: 170, svg: s, parts: { rim: [22, 56, "l"], body: [210, 100, "r"], base: [60, 158, "l"] } };
}
function fryingPan() {
  let s = path("M20 60 L160 60 L150 104 Q148 112 138 112 L42 112 Q32 112 30 104 Z", K.metalDark);
  s += rect(14, 54, 152, 10, 5, K.metal) + rect(160, 54, 26, 12, 3, K.metal) + rect(184, 50, 96, 20, 9, K === COLOR ? "#3b3b3b" : "#9a9a9a");
  return { w: 290, h: 122, svg: s, parts: { pan: [30, 92, "l"], handle: [250, 60, "r"] } };
}
function charcoalJiko() {
  const fire = KC("#e8692c", "#bdbdbd");
  let s = path("M40 70 L200 70 L184 170 L56 170 Z", KC("#9aa4b1"));
  s += path("M60 70 L180 70 L172 120 L68 120 Z", KC("#d9c6a5", "#e4e4e4"));
  for (const [x, y] of [[82, 96], [104, 102], [126, 96], [148, 100], [94, 82], [136, 82], [116, 84]]) s += circ(x, y, 9, K === COLOR ? "#2b2b2b" : "#6a6a6a");
  s += path("M92 78 Q100 60 108 78 Z", fire) + path("M126 78 Q134 58 142 78 Z", fire);
  s += line(70, 124, 170, 124, 2.4);
  for (let x = 80; x <= 160; x += 16) s += line(x, 120, x, 128, 1.4);
  s += rect(96, 136, 48, 26, 3, "#fff");
  for (const x of [62, 112, 162]) s += rect(x, 52, 14, 20, 2, KC("#6a6a6a", "#fff"));
  s += path("M60 170 L50 196 L64 196 L72 170 Z", KC("#6a6a6a", "#fff")) + path("M168 170 L176 196 L190 196 L180 170 Z", KC("#6a6a6a", "#fff"));
  return { w: 240, h: 200, svg: s, parts: { pot_rest: [62, 56, "l"], charcoal: [180, 94, "r"], grate: [176, 124, "r"], door: [144, 150, "r"], body: [44, 110, "l"], legs: [56, 190, "l"] } };
}
function needleThread() {
  let s = path("M20 70 L230 64 Q240 66 230 70 L20 74 Z", K.metal);
  s += `<ellipse cx="216" cy="67" rx="9" ry="3" fill="#fff" stroke="#000" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`;
  s += `<path d="M216 67 Q250 40 230 20 Q200 0 170 26 Q140 54 100 30" fill="none" stroke="${KC("#d7263d", "#000")}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  return { w: 250, h: 84, svg: s, parts: { point: [20, 72, "l"], eye: [216, 70, "r"], thread: [104, 32, "l"] } };
}
function crochetHook() {
  let s = path("M30 60 L230 60 L230 70 L30 70 Z", K.metal);
  s += path("M30 60 Q14 60 14 66 Q14 74 24 74 L24 70 Q20 70 20 66 Q22 63 30 64 Z", K.metal);
  s += rect(110, 54, 90, 22, 10, KC("#f0b429"));
  return { w: 250, h: 100, svg: s, parts: { hook: [16, 64, "l"], shaft: [60, 70, "l"], grip: [180, 66, "r"] } };
}
// A strip of cloth with a line of stitches; pattern = [[stitch length, gap]...] repeated, or "back".
const stitchStrip = (kind) => () => {
  const cloth = KC("#e8eef6");
  let s = rect(10, 20, 300, 60, 2, cloth) + line(10, 50, 310, 50, 0.6);
  const sew = (x1, x2) => `<line x1="${x1}" y1="50" x2="${x2}" y2="50" stroke="${KC("#c0392b", "#000")}" stroke-width="3.2" stroke-linecap="round"/>`;
  if (kind === "back") { for (let x = 24; x < 290; x += 20) s += sew(x, x + 19) + line(x + 19, 44, x + 19, 56, 1); }
  else {
    const [a, b] = { running: [12, 12], tacking_even: [24, 24], tacking_uneven: [36, 12] }[kind];
    for (let x = 24; x + a <= 300; x += a + b) s += sew(x, x + a);
  }
  return { w: 320, h: 100, svg: s, parts: { stitch: [24, 50, "l"], fabric: [300, 26, "r"] } };
};
function clothesline() {
  let s = rect(20, 30, 10, 150, 0, K.wood) + rect(290, 30, 10, 150, 0, K.wood);
  s += `<path d="M25 40 Q160 64 295 40" fill="none" stroke="#000" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
  s += path("M70 50 L150 56 L146 130 L74 126 Z", KC("#bfe0f7")) + path("M180 55 L250 49 L254 112 L184 118 Z", KC("#f7e38a"));
  for (const x of [80, 140, 190, 242]) s += rect(x - 3, 44 + (x > 160 ? 6 : 6) + (x === 140 || x === 190 ? 5 : 0) - 8, 6, 16, 1, K.wood);
  s += line(10, 180, 310, 180, 1.6);
  return { w: 320, h: 186, svg: s, parts: { line: [270, 44, "r"], peg: [80, 46, "l"], cloth: [74, 100, "l"], post: [295, 150, "r"] } };
}
function basin() {
  let s = path("M20 50 L220 50 L196 130 Q194 136 186 136 L54 136 Q46 136 44 130 Z", KC("#4aa3df", "#fff"));
  s += `<ellipse cx="120" cy="50" rx="100" ry="10" fill="${K.liquid}" stroke="#000" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`;
  return { w: 240, h: 146, svg: s, parts: { water: [120, 50, "r"], basin: [30, 90, "l"] } };
}

// Farm structures for Grades 4-6
function compostHeap() {
  const bands = [["base", "#8a6a3a", 168, 180], ["dry", "#e2c27a", 140, 168], ["green", "#7fbf5f", 116, 140], ["manure", "#7a5230", 96, 116], ["topsoil", "#a5763f", 78, 96]];
  let s = "";
  const xAt = (y) => 30 + (180 - y) * 0.45;
  for (const [, c, y1, y2] of bands) s += path(`M${xAt(y2)} ${y2} L${xAt(y1)} ${y1} L${300 - xAt(y1)} ${y1} L${300 - xAt(y2)} ${y2} Z`, K === COLOR ? c : "#fff");
  for (let x = 70; x < 230; x += 22) s += line(x, 172, x + 10, 176, 1.4);
  for (let x = 80; x < 220; x += 16) s += line(x, 160, x + 8, 150, 0.8);
  for (let x = 90; x < 210; x += 14) s += `<path d="M${x} 134 q4 -8 8 0" fill="none" stroke="#000" stroke-width="0.8"/>`;
  for (let x = 100; x < 200; x += 12) s += circ(x, 106, 2, "#000", 'stroke-width="0.5"');
  s += rect(146, 20, 8, 162, 2, K.wood);
  s += line(0, 180, 300, 180, 1.6);
  return { w: 300, h: 186, svg: s, parts: { stick: [150, 30, "r"], topsoil: [80, 87, "l"], manure: [72, 106, "l"], green: [64, 128, "l"], dry: [54, 154, "l"], base: [44, 174, "l"] } };
}
function nurseryBed() {
  const shade = KC("#c8a24a", "#e4e4e4");
  let s = "";
  for (const x of [40, 280]) s += rect(x - 4, 40, 8, 120, 0, K.wood);
  s += path("M20 36 L300 36 L300 48 L20 48 Z", shade);
  for (let x = 26; x < 300; x += 12) s += line(x, 36, x + 6, 48, 0.8);
  s += path("M20 150 L300 150 L300 170 L20 170 Z", KC("#a5763f"));
  for (let x = 50; x < 280; x += 20) s += `<path d="M${x} 150 L${x} 126 M${x} 136 q-9 -9 -14 -2 M${x} 136 q9 -9 14 -2" fill="none" stroke="${KC("#2e7d32", "#000")}" stroke-width="1.6"/>`;
  s += line(0, 170, 320, 170, 1.6);
  return { w: 320, h: 176, svg: s, parts: { shade: [300, 42, "r"], post: [284, 100, "r"], seedlings: [50, 140, "l"], bed: [24, 162, "l"] } };
}
// Cross-sections of seedbeds; level is how far the bed sits above (+) or below (-) the ground.
const seedbed = (level) => () => {
  const soil = KC("#a5763f", "#e4e4e4");
  const top = 100 - level;
  let s = path(`M10 100 L70 100 L70 ${top} L250 ${top} L250 100 L310 100 L310 150 L10 150 Z`, KC("#c9a56b", "#fff"));
  s += path(`M70 ${top} L250 ${top} L250 ${top + 14} L70 ${top + 14} Z`, soil, 'stroke="none"');
  for (let x = 90; x < 240; x += 26) s += `<path d="M${x} ${top} L${x} ${top - 24} M${x} ${top - 12} q-10 -10 -16 -2 M${x} ${top - 12} q10 -10 16 -2" fill="none" stroke="${KC("#2e7d32", "#000")}" stroke-width="1.6"/>`;
  return { w: 320, h: 156, svg: s, parts: { bed: [250, top + 8, "r"], ground: [14, 106, "l"] } };
};
function bottleDrip() {
  let s = rect(36, 30, 8, 180, 0, K.wood) + rect(36, 30, 120, 8, 0, K.wood) + line(150, 38, 150, 60, 1.2);
  s += path("M128 60 L172 60 L172 140 Q172 150 162 156 L158 162 L142 162 L138 156 Q128 150 128 140 Z", "#fff");
  s += shade("M129 90 L171 90 L171 140 Q171 150 161 155 L157 161 L143 161 L139 155 Q129 150 129 140 Z");
  for (const y of [174, 190]) s += `<path d="M150 ${y} q-3 5 0 8 q3 -3 0 -8" fill="${K.liquid}" stroke="#000" stroke-width="1"/>`;
  s += path("M0 210 L300 210 L300 240 L0 240 Z", KC("#a5763f", "#e4e4e4"));
  s += rect(171, 140, 6, 70, 0, KC("#2e7d32", "#fff")) + `<path d="M174 166 q-24 -10 -30 4 q14 6 30 -4 M174 152 q24 -10 30 4 q-14 6 -30 -4" fill="${KC("#7fbf5f", "#fff")}" stroke="#000" stroke-width="1.4"/>`;
  return { w: 300, h: 244, svg: s, parts: { bottle: [128, 76, "l"], water: [172, 110, "r"], drip: [146, 186, "l"], plant: [204, 152, "r"], soil: [240, 226, "r"] } };
}
function scarecrow() {
  let s = rect(146, 40, 10, 190, 0, K.wood) + rect(60, 92, 182, 10, 0, K.wood);
  s += path("M110 96 L192 96 L200 176 L102 176 Z", KC("#4aa3df"));
  s += circ(151, 62, 22, KC("#f1d9a7"));
  s += path("M118 44 L184 44 L172 34 L130 34 Z", KC("#c8a24a")) + rect(108, 42, 86, 6, 2, KC("#c8a24a"));
  s += circ(144, 60, 2.5, "#000") + circ(158, 60, 2.5, "#000") + `<path d="M142 70 q9 6 18 0" fill="none" stroke="#000" stroke-width="1.4"/>`;
  for (let x = 20; x < 300; x += 26) s += `<path d="M${x} 230 L${x} 200 M${x} 210 q-9 -9 -14 -2 M${x} 210 q9 -9 14 -2" fill="none" stroke="${KC("#2e7d32", "#000")}" stroke-width="1.6"/>`;
  s += line(0, 230, 300, 230, 1.6);
  return { w: 300, h: 236, svg: s, parts: { hat: [184, 40, "r"], head: [128, 64, "l"], arms: [242, 96, "r"], clothes: [104, 140, "l"], pole: [156, 200, "r"] } };
}
function moistBedGarden() {
  let s = path("M10 80 L60 80 L60 170 L260 170 L260 80 L310 80 L310 196 L10 196 Z", KC("#c9a56b", "#fff"));
  s += path("M60 160 L260 160 L260 170 L60 170 Z", K === COLOR ? "#4d4d4d" : "#9a9a9a");
  s += path("M60 96 L260 96 L260 160 L60 160 Z", KC("#7a5230", "#e4e4e4"));
  for (let x = 72; x < 256; x += 14) s += line(x, 90, x + 8, 96, 1.2);
  for (let x = 90; x < 250; x += 36) s += `<path d="M${x} 90 L${x} 64 M${x} 74 q-10 -10 -16 -2 M${x} 74 q10 -10 16 -2" fill="none" stroke="${KC("#2e7d32", "#000")}" stroke-width="1.8"/>`;
  return { w: 320, h: 200, svg: s, parts: { crop: [90, 66, "l"], mulch: [256, 92, "r"], soil: [256, 128, "r"], polythene: [256, 166, "r"], ground: [14, 120, "l"] } };
}
function tyreGarden() {
  let s = "";
  for (const [y, w] of [[150, 200], [110, 180], [70, 160]]) s += rect(160 - w / 2, y, w, 34, 16, K === COLOR ? "#2b2b2b" : "#9a9a9a");
  s += path("M96 70 L224 70 L224 78 L96 78 Z", KC("#7a5230", "#e4e4e4"));
  for (let x = 112; x < 216; x += 26) s += `<path d="M${x} 72 L${x} 40 M${x} 52 q-10 -10 -16 -2 M${x} 52 q10 -10 16 -2" fill="none" stroke="${KC("#2e7d32", "#000")}" stroke-width="1.8"/>`;
  s += line(20, 184, 300, 184, 1.6);
  return { w: 320, h: 190, svg: s, parts: { crops: [112, 44, "l"], soil: [224, 74, "r"], tyre: [260, 166, "r"] } };
}
function rabbitHutch() {
  let s = path("M30 46 L290 30 L290 46 L30 62 Z", KC("#9aa4b1"));
  s += rect(40, 60, 240, 100, 0, K.wood);
  s += rect(56, 72, 120, 76, 0, "#fff");
  for (let x = 66; x < 176; x += 10) s += line(x, 72, x, 148, 0.7);
  for (let y = 82; y < 148; y += 10) s += line(56, y, 176, y, 0.7);
  s += rect(192, 72, 76, 76, 0, K.wood) + circ(258, 110, 3, "#000");
  s += rect(40, 160, 240, 8, 0, K.wood);
  for (const x of [48, 264]) s += rect(x, 168, 10, 50, 0, K.wood);
  s += line(10, 218, 310, 218, 1.6);
  return { w: 320, h: 222, svg: s, parts: { roof: [290, 38, "r"], wire_mesh: [60, 110, "l"], door: [268, 90, "r"], floor: [44, 164, "l"], legs: [264, 196, "r"] } };
}

// Our environment: weather, plants, the flag, water, light and road safety
const sunAt = (cx, cy, r) => {
  let s = "";
  for (let a = 0; a < 360; a += 45) { const t = (a * Math.PI) / 180; s += line(cx + Math.cos(t) * (r + 6), cy + Math.sin(t) * (r + 6), cx + Math.cos(t) * (r + 18), cy + Math.sin(t) * (r + 18), 2.4); }
  return s + circ(cx, cy, r, KC("#ffc93c"));
};
const cloudAt = (x, y, k = 1, fill = "#fff") => path(`M${x} ${y} q${-30 * k} 0 ${-30 * k} ${-22 * k} q0 ${-22 * k} ${26 * k} ${-22 * k} q${8 * k} ${-26 * k} ${40 * k} ${-22 * k} q${26 * k} ${-14 * k} ${46 * k} ${10 * k} q${30 * k} 0 ${30 * k} ${26 * k} q0 ${30 * k} ${-30 * k} ${30 * k} Z`, fill);
const weather = (kind) => () => {
  let s = "";
  if (kind === "sunny") s = sunAt(80, 70, 30);
  if (kind === "cloudy") s = cloudAt(60, 100, 1, KC("#d5dbe3")) + cloudAt(90, 80, 0.8, "#fff");
  if (kind === "partly") s = sunAt(128, 44, 22) + cloudAt(50, 120, 0.9, "#fff");
  if (kind === "rainy") { s = cloudAt(50, 80, 1, KC("#9aa4b1", "#d6d6d6")); for (const [x, y] of [[40, 96], [64, 104], [88, 96], [112, 104], [52, 122], [100, 122]]) s += line(x, y, x - 6, y + 14, 2.2); }
  if (kind === "windy") { for (const [y, l] of [[50, 110], [80, 130], [110, 100]]) s += `<path d="M20 ${y} L${20 + l} ${y} q16 0 16 -12 q0 -12 -14 -10" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>`; }
  return { w: 230, h: 150, svg: `<g transform="translate(20 10)">${s}</g>`, parts: {} };
};
function plantParts() {
  const g = KC("#3c9a40", "#fff"), lf = KC("#7fbf5f", "#fff");
  let s = path("M0 200 L240 200 L240 250 L0 250 Z", KC("#c9a56b", "#e4e4e4"), 'stroke="none"') + line(0, 200, 240, 200, 1.6);
  s += `<path d="M120 200 L118 226 L104 246 M118 226 L134 246 M119 214 L98 230 M119 214 L142 232 M110 238 L96 244 M128 240 L146 244" fill="none" stroke="#000" stroke-width="1.6"/>`;
  s += rect(116, 60, 8, 140, 3, g);
  s += path("M120 150 Q80 126 52 146 Q84 168 120 150 Z", lf) + line(120, 150, 60, 146, 0.8);
  s += path("M120 118 Q162 92 190 112 Q158 136 120 118 Z", lf) + line(120, 118, 184, 112, 0.8);
  s += path("M120 172 Q156 162 172 176 Q150 190 120 172 Z", lf);
  for (let a = 0; a < 360; a += 60) { const t = (a * Math.PI) / 180; s += `<ellipse cx="${r1(120 + Math.cos(t) * 16)}" cy="${r1(42 + Math.sin(t) * 16)}" rx="11" ry="7" transform="rotate(${a} ${r1(120 + Math.cos(t) * 16)} ${r1(42 + Math.sin(t) * 16)})" fill="${KC("#f2a0c0")}" stroke="#000" stroke-width="1.4"/>`; }
  s += circ(120, 42, 8, KC("#ffc93c"));
  s += circ(70, 100, 12, KC("#e8692c")) + line(70, 88, 116, 96, 1.4);
  return { w: 240, h: 252, svg: s, parts: { flower: [134, 30, "r"], fruit: [58, 100, "l"], leaf: [186, 112, "r"], stem: [124, 84, "r"], roots: [100, 240, "l"] } };
}
function kenyaFlag() {
  const black = "#000", red = K === COLOR ? "#bb0000" : "#9a9a9a", green = K === COLOR ? "#006600" : "#5a5a5a";
  let s = rect(10, 10, 300, 60, 0, black) + rect(10, 70, 300, 10, 0, "#fff", 'stroke="none"') + rect(10, 80, 300, 60, 0, red, 'stroke="none"') + rect(10, 140, 300, 10, 0, "#fff", 'stroke="none"') + rect(10, 150, 300, 60, 0, green, 'stroke="none"');
  s += rect(10, 10, 300, 200, 0, "none");
  s += line(118, 20, 202, 200, 3) + line(202, 20, 118, 200, 3);
  s += path("M160 22 Q214 70 160 198 Q106 70 160 22 Z", red, 'stroke="#fff" stroke-width="2.5"');
  s += path("M160 24 Q184 44 192 78 L128 78 Q136 44 160 24 Z", black, 'stroke="#fff" stroke-width="1.5"');
  s += path("M128 142 L192 142 Q186 172 160 196 Q134 172 128 142 Z", black, 'stroke="#fff" stroke-width="1.5"');
  s += `<ellipse cx="160" cy="110" rx="9" ry="22" fill="#fff" stroke="#000" stroke-width="1"/>`;
  return { w: 320, h: 220, svg: s, parts: { black: [300, 30, "r"], white: [300, 75, "r"], red: [300, 110, "r"], green: [300, 190, "r"], shield: [190, 110, "r"], spears: [124, 30, "l"] } };
}
function waterTank() {
  let s = path("M50 40 L190 40 L196 190 L44 190 Z", KC("#2b6cb0", "#fff"));
  for (const y of [70, 100, 130, 160]) s += line(48, y, 194, y, 0.8);
  s += rect(100, 26, 40, 16, 3, KC("#2b6cb0", "#fff"));
  s += rect(196, 168, 26, 8, 2, K.metal) + rect(214, 158, 6, 10, 1, K.metal);
  s += rect(30, 190, 180, 14, 0, KC("#9aa4b1"));
  return { w: 240, h: 210, svg: s, parts: { lid: [140, 32, "r"], tank: [48, 110, "l"], tap: [222, 172, "r"], stand: [30, 198, "l"] } };
}
function jerrycan() {
  let s = path("M40 50 L170 50 L170 200 L40 200 Z", KC("#f0b429", "#fff"), 'stroke-linejoin="round"');
  s += rect(60, 30, 70, 26, 8, "none") + rect(76, 36, 38, 12, 6, "#fff");
  s += rect(140, 24, 22, 26, 3, KC("#d64541", "#9a9a9a"));
  s += path("M60 80 L150 80 L150 170 L60 170 Z", "none");
  return { w: 200, h: 206, svg: s, parts: { cap: [162, 32, "r"], handle: [60, 40, "l"], body: [40, 140, "l"] } };
}
function claypot() {
  let s = path("M80 40 L160 40 L156 60 Q220 90 210 150 Q200 210 120 214 Q40 210 30 150 Q20 90 84 60 Z", KC("#b5653a", "#fff"));
  s += rect(70, 30, 100, 12, 4, K.wood);
  for (let x = 60; x < 190; x += 14) s += line(x, 120, x + 7, 128, 1);
  return { w: 240, h: 218, svg: s, parts: { cover: [170, 34, "r"], neck: [80, 56, "l"], pot: [208, 150, "r"] } };
}
function candle() {
  let s = rect(56, 70, 48, 130, 4, "#fff") + `<path d="M80 60 L80 70" stroke="#000" stroke-width="2"/>`;
  s += path("M80 22 Q96 48 80 62 Q64 48 80 22 Z", K.luminous);
  s += `<ellipse cx="80" cy="200" rx="50" ry="8" fill="${K.metal}" stroke="#000" stroke-width="1.6"/>`;
  return { w: 160, h: 212, svg: s, parts: { flame: [94, 38, "r"], wick: [80, 66, "r"], wax: [58, 140, "l"] } };
}
function lantern() {
  let s = path("M60 30 Q100 0 140 30", "none") + rect(76, 30, 48, 14, 4, K.metal);
  s += path("M70 44 L130 44 Q150 90 130 130 L70 130 Q50 90 70 44 Z", K.jacket);
  s += path("M100 70 Q112 92 100 104 Q88 92 100 70 Z", K.luminous) + rect(94, 104, 12, 10, 1, K.metalDark);
  s += rect(60, 130, 80, 40, 8, K.metal) + rect(66, 150, 68, 14, 4, K === COLOR ? "#d6e6ff" : "#e4e4e4", 'stroke="none"');
  s += rect(140, 140, 16, 8, 2, K.metalDark);
  return { w: 200, h: 176, svg: s, parts: { handle: [60, 30, "l"], glass: [138, 70, "r"], flame: [112, 88, "r"], tank: [60, 156, "l"], knob: [156, 144, "r"] } };
}
function signStop() {
  const pts = []; for (let i = 0; i < 8; i++) { const t = ((i * 45 + 22.5) * Math.PI) / 180; pts.push(`${r1(70 + Math.cos(t) * 60)},${r1(70 + Math.sin(t) * 60)}`); }
  let s = `<polygon points="${pts.join(" ")}" fill="${KC("#d0021b", "#000")}" stroke="#000" stroke-width="2"/>`;
  s += text(70, 72, "STOP", "middle", 'fill="#fff" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="30"');
  return { w: 140, h: 140, svg: s, parts: {} };
}
function signCrossing() {
  let s = `<polygon points="70,10 132,122 8,122" fill="#fff" stroke="${KC("#d0021b", "#000")}" stroke-width="9" stroke-linejoin="round"/>`;
  s += circ(72, 52, 7, "#000") + `<path d="M70 60 L66 84 L56 104 M66 84 L78 104 M68 68 L56 80 M69 68 L82 76" fill="none" stroke="#000" stroke-width="5" stroke-linecap="round"/>`;
  for (let x = 34; x < 110; x += 14) s += rect(x, 108, 8, 6, 0, "#000", 'stroke="none"');
  return { w: 140, h: 132, svg: s, parts: {} };
}
function zebraCrossing() {
  let s = rect(10, 20, 300, 140, 0, KC("#6a6a6a", "#d6d6d6"));
  for (let x = 40; x < 290; x += 34) s += rect(x, 40, 18, 100, 0, "#fff", 'stroke="none"');
  s += rect(10, 6, 300, 14, 0, KC("#d9c6a5", "#fff")) + rect(10, 160, 300, 14, 0, KC("#d9c6a5", "#fff"));
  return { w: 320, h: 180, svg: s, parts: { stripes: [300, 90, "r"], road: [14, 150, "l"], pavement: [14, 13, "l"] } };
}

// Music, art and sport
function drum() {
  const body = KC("#b07a45");
  let s = path("M40 50 L200 50 L180 200 L60 200 Z", body);
  s += `<ellipse cx="120" cy="50" rx="80" ry="16" fill="${KC("#f1d9a7")}" stroke="#000" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`;
  for (let i = 0; i < 7; i++) { const x1 = 52 + i * 22, x2 = 70 + i * 17; s += line(x1, 62, x2, 190, 1.2); s += line(x1 + 11, 64, x2 - 8, 190, 1.2); }
  s += `<ellipse cx="120" cy="200" rx="60" ry="10" fill="${body}" stroke="#000" stroke-width="1.8"/>`;
  return { w: 240, h: 214, svg: s, parts: { skin: [196, 46, "r"], laces: [182, 120, "r"], body: [52, 150, "l"] } };
}
function kayamba() {
  let s = rect(20, 40, 280, 90, 4, KC("#e2c27a"));
  for (let x = 32; x < 300; x += 12) s += line(x, 40, x, 130, 1);
  s += rect(14, 34, 292, 10, 3, K.wood) + rect(14, 126, 292, 10, 3, K.wood);
  for (const [x, y] of [[80, 84], [150, 70], [220, 96], [120, 104], [250, 66]]) s += `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#000"/>`;
  return { w: 320, h: 150, svg: s, parts: { frame: [306, 38, "r"], reeds: [20, 84, "l"], seeds: [150, 70, "r"] } };
}
function shaker() {
  let s = circ(90, 90, 60, KC("#c8a24a")) + rect(140, 82, 120, 16, 6, K.wood);
  for (const [x, y] of [[70, 80], [100, 70], [90, 104], [62, 108], [114, 94]]) s += circ(x, y, 3, "#000");
  return { w: 270, h: 160, svg: s, parts: { gourd: [40, 90, "l"], seeds: [70, 80, "l"], handle: [250, 90, "r"] } };
}
function fiddle() {
  let s = rect(14, 80, 220, 14, 5, K.wood);
  s += rect(220, 56, 70, 62, 8, KC("#b07a45")) + `<ellipse cx="290" cy="87" rx="8" ry="31" fill="${KC("#f1d9a7")}" stroke="#000" stroke-width="1.8"/>`;
  s += line(20, 74, 292, 74, 1.4) + rect(34, 66, 10, 22, 2, KC("#6a6a6a", "#fff"));
  s += `<path d="M50 150 Q160 112 270 150" fill="none" stroke="${K === COLOR ? "#7a5230" : "#000"}" stroke-width="4"/>` + line(54, 150, 266, 150, 1.2);
  return { w: 304, h: 160, svg: s, parts: { neck: [20, 94, "l"], string: [120, 74, "l"], peg: [38, 66, "l"], resonator: [250, 58, "r"], skin: [296, 104, "r"], bow: [160, 132, "r"] } };
}
function recorder() {
  const body = KC("#f3ead2");
  let s = path("M20 48 L70 44 L70 72 L20 68 Q12 58 20 48 Z", body);
  s += rect(70, 44, 210, 28, 6, body) + path("M280 46 L310 38 L310 78 L280 70 Z", body);
  s += rect(46, 50, 12, 8, 1, "#fff") + path("M46 50 L58 50 L52 56 Z", "#000");
  for (const x of [104, 128, 152, 186, 210, 234]) s += circ(x, 58, 4.5, "#000");
  s += circ(256, 58, 3, "#000") + circ(266, 58, 3, "#000");
  s += line(70, 44, 70, 72, 1) + line(170, 44, 170, 72, 1);
  return { w: 320, h: 100, svg: s, parts: { mouthpiece: [16, 58, "l"], window: [52, 48, "l"], finger_holes: [128, 66, "l"], head_joint: [60, 74, "l"], bell: [312, 60, "r"] } };
}
function horn() {
  let s = path("M20 120 Q80 30 220 40 L240 92 Q120 90 46 136 Z", KC("#e8dcc0"));
  s += `<ellipse cx="230" cy="66" rx="12" ry="27" transform="rotate(-20 230 66)" fill="#fff" stroke="#000" stroke-width="1.8"/>`;
  s += `<ellipse cx="96" cy="86" rx="9" ry="5" fill="#000"/>`;
  return { w: 260, h: 150, svg: s, parts: { mouth_hole: [96, 80, "l"], bell: [242, 60, "r"], tip: [24, 124, "l"] } };
}
const lineKind = (kind) => () => {
  const W = `fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  const d = { straight: "M10 40 L150 40", curved: "M10 60 Q80 0 150 60", zigzag: "M10 60 L35 20 L60 60 L85 20 L110 60 L135 20 L150 44", wavy: "M10 40 q17 -26 35 0 t35 0 t35 0 t35 0", dotted: "M10 40 L150 40", spiral: "M80 40 m0 0 a4 4 0 1 1 8 0 a8 8 0 1 1 -16 0 a12 12 0 1 1 24 0 a16 16 0 1 1 -32 0 a20 20 0 1 1 40 0" }[kind];
  return { w: 160, h: 80, svg: `<path d="${d}" ${W}${kind === "dotted" ? ' stroke-dasharray="1 10" stroke-width="5"' : ""}/>`, parts: {} };
};
const shapeKind = (kind) => () => {
  const f = KC({ circle: "#f7c08a", square: "#bfe0f7", triangle: "#9fd8a5", rectangle: "#f7e38a", oval: "#c9a6e6" }[kind]);
  const s = { circle: circ(70, 70, 56, f), square: rect(14, 14, 112, 112, 0, f), triangle: path("M70 12 L130 126 L10 126 Z", f), rectangle: rect(4, 34, 152, 76, 0, f), oval: `<ellipse cx="80" cy="70" rx="74" ry="46" fill="${f}" stroke="#000" stroke-width="1.8"/>` }[kind];
  return { w: kind === "rectangle" || kind === "oval" ? 160 : 140, h: 140, svg: s, parts: {} };
};
function roundersBat() {
  let s = path("M20 56 L110 50 Q260 44 290 50 Q300 60 290 70 Q260 76 110 70 L20 64 Z", K.wood);
  s += rect(12, 52, 80, 16, 6, KC("#3b3b3b", "#9a9a9a"));
  return { w: 304, h: 120, svg: s, parts: { handle: [30, 60, "l"], barrel: [240, 50, "r"] } };
}
function relayBaton() {
  let s = rect(20, 40, 260, 34, 16, KC("#f0b429"));
  s += `<ellipse cx="270" cy="57" rx="7" ry="16" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
  return { w: 300, h: 110, svg: s, parts: {} };
}

// ---------------- animals, food and people (Grades 1-6) ----------------
const ell = (cx, cy, rx, ry, fill = "#fff", extra = "") => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${rx}" ry="${ry}" fill="${fill}" ${attrs(extra)}/>`;
const legs = (xs, y1, y2, w = 8, fill = "#fff") => xs.map((x) => rect(x, y1, w, y2 - y1, 3, fill)).join("");
const eye = (x, y, r = 2.6) => circ(x, y, r, "#000", 'stroke-width="0.5"');
const ground = (w, y) => line(4, y, w - 4, y, 1.4);

// Animals (side view, facing right)
function cow() {
  const c = KC("#fff"), sp = K === COLOR ? "#3b3b3b" : "#9a9a9a";
  let s = legs([62, 80, 158, 176], 110, 168, 12, c);
  s += path("M50 62 Q50 46 70 46 L180 46 Q198 46 198 64 L198 104 Q198 118 182 118 L66 118 Q50 118 50 104 Z", c);
  s += path("M80 56 q14 -6 22 8 q-4 18 -20 12 q-12 -6 -2 -20 Z", sp) + path("M140 82 q18 -8 26 6 q-2 16 -20 12 q-14 -4 -6 -18 Z", sp);
  s += path("M110 118 q8 14 18 0", KC("#f2a0c0"));
  s += path("M196 54 L214 40 Q236 40 240 58 L244 84 Q244 96 232 96 L222 96 Q212 92 208 76 Z", c);
  s += path("M214 40 Q206 26 196 28", "none", 'stroke-width="3"') + path("M226 40 Q232 26 242 26", "none", 'stroke-width="3"');
  s += ell(236, 88, 9, 7, KC("#f2a0c0")) + eye(226, 58) + path("M206 46 l-12 -6 l4 12 Z", c);
  s += path("M50 60 Q34 80 40 120", "none", 'stroke-width="2"') + path("M40 118 l-6 10 l10 -2 Z", "#000");
  s += ground(250, 168);
  return { w: 250, h: 172, svg: s, parts: { horns: [242, 28, "r"], udder: [118, 128, "r"], tail: [38, 112, "l"], hooves: [64, 166, "l"] } };
}
function goat() {
  const c = KC("#d9c6a5", "#fff");
  let s = legs([60, 74, 132, 146], 92, 150, 8, c);
  s += path("M48 70 Q48 56 64 56 L142 56 Q158 56 158 72 L158 88 Q158 100 144 100 L62 100 Q48 100 48 88 Z", c);
  s += path("M48 62 L40 50", "none", 'stroke-width="3"');
  s += path("M150 60 L170 34 Q190 32 196 46 L204 66 Q204 76 194 76 Q184 74 176 62 L164 74 Z", c);
  s += path("M176 36 Q170 18 156 16", "none", 'stroke-width="3"') + path("M194 70 l-4 16 l-4 -14", c) + eye(186, 46) + path("M170 40 l-14 -4 l8 10 Z", c);
  s += ground(214, 150);
  return { w: 214, h: 154, svg: s, parts: { horns: [158, 16, "l"], beard: [190, 84, "r"], tail: [40, 50, "l"] } };
}
function sheep() {
  const wool = KC("#f5f1e6", "#fff"), dark = K === COLOR ? "#3b3b3b" : "#6a6a6a";
  let s = legs([66, 82, 136, 152], 96, 150, 8, dark);
  let b = "M56 80";
  for (const [x, y] of [[60, 58], [84, 50], [110, 48], [136, 50], [160, 60], [168, 84], [156, 104], [130, 108], [104, 110], [78, 108], [56, 100]]) b += ` Q${x - 6} ${y - 10} ${x} ${y}`;
  s += path(b + " Q46 92 56 80 Z", wool);
  s += path("M162 62 Q170 46 186 48 Q200 52 202 70 Q200 86 186 86 Q172 84 166 74 Z", dark) + ell(170, 54, 8, 4, dark) + circ(188, 62, 2.6, "#fff", 'stroke-width="0.5"');
  s += ground(214, 150);
  return { w: 214, h: 154, svg: s, parts: { wool: [110, 46, "r"], head: [202, 70, "r"] } };
}
function chicken() {
  const c = KC("#e8a35b", "#fff"), comb = KC("#d7263d", "#9a9a9a");
  let s = path("M60 70 Q40 40 56 24 Q66 40 76 50 Q72 30 84 20 Q88 44 92 56 Z", KC("#7a5230", "#fff"));
  s += path("M54 70 Q54 120 110 120 Q150 120 152 84 L146 60 Q140 44 124 46 Q100 74 54 70 Z", c);
  s += path("M118 48 Q114 22 134 18 Q154 18 154 40 Q152 58 136 62 Z", c);
  s += path("M128 18 q2 -12 8 -4 q4 -10 8 0 q6 -6 6 6 Z", comb) + path("M154 30 l14 6 l-14 4 Z", KC("#f0b429")) + path("M146 44 q6 10 -2 14 q-6 -6 2 -14 Z", comb) + eye(142, 30);
  s += path("M80 84 Q104 104 128 84", "none", 'stroke-width="1.4"');
  s += line(96, 120, 92, 150, 2.4) + line(116, 120, 120, 150, 2.4) + line(92, 150, 82, 154, 2) + line(92, 150, 100, 154, 2) + line(120, 150, 112, 154, 2) + line(120, 150, 130, 154, 2);
  s += ground(180, 154);
  return { w: 180, h: 158, svg: s, parts: { comb: [136, 10, "r"], beak: [168, 36, "r"], wattle: [150, 54, "r"], wing: [100, 94, "l"], tail: [56, 26, "l"] } };
}
function rabbit() {
  const c = KC("#ece4d6", "#fff");
  let s = ell(92, 104, 52, 38, c) + ell(48, 116, 10, 10, "#fff");
  s += ell(146, 74, 26, 22, c);
  s += path("M136 58 Q120 10 132 6 Q146 10 146 56 Z", c) + path("M150 56 Q156 8 168 10 Q176 18 158 60 Z", c);
  s += eye(156, 70) + ell(170, 80, 3, 2.5, KC("#f2a0c0", "#000")) + line(170, 82, 186, 78, 0.8) + line(170, 83, 186, 88, 0.8);
  s += ell(130, 138, 22, 7, c) + ell(72, 140, 26, 6, c);
  s += ground(200, 146);
  return { w: 200, h: 150, svg: s, parts: { ears: [150, 10, "r"], tail: [40, 114, "l"], whiskers: [186, 84, "r"] } };
}
function donkey() {
  const c = KC("#9aa4b1", "#fff");
  let s = legs([60, 76, 150, 166], 100, 168, 10, c);
  s += path("M46 68 Q46 54 62 54 L162 54 Q178 54 178 70 L178 94 Q178 108 162 108 L62 108 Q46 108 46 94 Z", c);
  s += path("M168 62 L196 30 Q212 26 222 40 L236 76 Q238 92 224 92 Q212 90 202 72 L188 82 Z", c);
  s += path("M196 30 L186 2 L204 26 Z", c) + path("M206 28 L206 0 L216 30 Z", c) + eye(212, 46) + ell(228, 82, 6, 4, KC("#6a6a6a", "#9a9a9a"));
  s += path("M172 58 Q186 40 196 30", "none", 'stroke-width="4"');
  s += path("M46 64 Q34 84 38 116", "none", 'stroke-width="2"') + path("M38 114 l-5 10 l9 -2 Z", "#000");
  s += ground(244, 168);
  return { w: 244, h: 172, svg: s, parts: { ears: [208, 2, "r"], mane: [178, 46, "l"], tail: [36, 112, "l"], hooves: [62, 166, "l"] } };
}
function pig() {
  const c = KC("#f5c2cf", "#fff");
  let s = legs([66, 82, 136, 152], 110, 146, 10, c);
  s += ell(110, 90, 66, 34, c);
  s += ell(176, 84, 22, 20, c) + ell(196, 88, 8, 10, c) + circ(194, 85, 1.6, "#000") + circ(198, 91, 1.6, "#000");
  s += path("M168 66 L162 50 L180 62 Z", c) + eye(182, 78);
  s += path("M44 86 q-12 -6 -6 -14 q8 -2 4 8", "none", 'stroke-width="1.8"');
  s += ground(214, 146);
  return { w: 214, h: 150, svg: s, parts: { snout: [204, 88, "r"], ears: [162, 50, "l"], tail: [36, 76, "l"] } };
}
function camel() {
  const c = KC("#d9b57a", "#fff");
  let s = legs([66, 82, 156, 172], 116, 196, 10, c);
  s += path("M50 110 Q48 80 74 76 Q96 30 120 74 Q146 76 172 82 Q190 88 188 112 Q186 124 170 124 L66 124 Q50 124 50 110 Z", c);
  s += path("M176 88 Q196 60 196 30 L214 26 Q232 28 234 40 Q232 48 220 48 L210 48 Q206 80 188 102 Z", c) + eye(218, 34) + path("M208 26 l-4 -8 l8 4 Z", c);
  s += path("M50 96 Q40 110 44 130", "none", 'stroke-width="2"');
  s += ground(244, 196);
  return { w: 244, h: 200, svg: s, parts: { hump: [98, 56, "l"], neck: [204, 70, "r"], legs: [80, 170, "l"] } };
}
function dog() {
  const c = KC("#c8955a", "#fff");
  let s = legs([60, 76, 136, 152], 96, 150, 9, c);
  s += path("M50 74 Q50 60 66 60 L148 60 Q164 60 164 76 L164 90 Q164 102 150 102 L64 102 Q50 102 50 90 Z", c);
  s += path("M150 66 L166 38 Q184 30 196 42 L212 58 Q214 70 202 70 L182 72 Z", c) + path("M166 40 Q158 50 164 64 Q176 58 176 42 Z", KC("#7a5230", "#9a9a9a"));
  s += eye(186, 48) + circ(212, 60, 3.5, "#000");
  s += path("M52 70 Q30 54 36 36", "none", 'stroke-width="3"');
  s += ground(220, 150);
  return { w: 220, h: 154, svg: s, parts: { ears: [172, 52, "r"], nose: [216, 60, "r"], tail: [34, 38, "l"] } };
}
function cat() {
  const c = KC("#9a9a9a", "#fff");
  let s = path("M60 140 Q40 80 80 70 Q120 64 130 100 Q138 130 120 140 Z", c);
  s += circ(116, 56, 26, c) + path("M96 42 L94 18 L110 34 Z", c) + path("M124 32 L140 16 L138 40 Z", c);
  s += eye(108, 54) + eye(126, 54) + path("M114 64 l4 4 l4 -4", "none", 'stroke-width="1.2"');
  for (const [a, b] of [[98, 64], [98, 70]]) s += line(a, b, 78, b - 4, 0.8);
  for (const [a, b] of [[136, 64], [136, 70]]) s += line(a, b, 156, b - 4, 0.8);
  s += path("M60 136 Q20 132 30 100", "none", 'stroke-width="4"');
  s += ground(170, 142);
  return { w: 170, h: 146, svg: s, parts: { ears: [140, 16, "r"], whiskers: [156, 62, "r"], tail: [30, 104, "l"] } };
}
function fish() {
  const c = KC("#8fc1ee", "#fff");
  let s = path("M30 70 L6 40 L8 100 Z", c);
  s += path("M28 70 Q80 20 150 50 Q174 62 176 70 Q174 78 150 90 Q80 120 28 70 Z", c);
  s += path("M86 36 Q100 18 120 38 Z", c) + path("M96 100 Q106 116 120 104 Z", c);
  s += path("M130 50 Q138 70 130 90", "none", 'stroke-width="1.4"') + eye(152, 64, 3.2);
  for (const x of [70, 90, 110]) s += `<path d="M${x} 60 q6 10 0 20" fill="none" stroke="#000" stroke-width="0.8"/>`;
  return { w: 184, h: 130, svg: s, parts: { tail: [8, 70, "l"], fins: [104, 28, "r"], gills: [132, 88, "r"], eye: [156, 60, "r"] } };
}
function bee() {
  const y = KC("#f7c948", "#fff"), d = K === COLOR ? "#2b2b2b" : "#6a6a6a";
  let s = ell(80, 46, 30, 18, KC("#e6f2ff", "#fff")) + ell(108, 42, 24, 15, KC("#e6f2ff", "#fff"));
  s += ell(96, 90, 56, 34, y);
  for (const x of [78, 98, 118]) s += path(`M${x} 58 Q${x + 8} 90 ${x} 122 L${x + 9} 122 Q${x + 17} 90 ${x + 9} 58 Z`, d, 'stroke="none"');
  s += ell(96, 90, 56, 34, "none") + circ(160, 82, 18, d) + eye(166, 78, 2.4).replace('fill="#000"', 'fill="#fff"');
  s += path("M168 66 Q176 46 186 44", "none", 'stroke-width="1.6"') + path("M40 90 L22 94 L40 98 Z", "#000");
  return { w: 196, h: 132, svg: s, parts: { wings: [96, 26, "r"], sting: [22, 94, "l"], antennae: [186, 44, "r"] } };
}
function bird() {
  const c = KC("#7aa6d6", "#fff");
  let s = path("M40 80 L10 62 L14 92 Z", c);
  s += ell(88, 84, 50, 28, c) + circ(138, 62, 20, c);
  s += path("M156 58 L176 64 L156 70 Z", KC("#f0b429")) + eye(144, 58);
  s += path("M70 76 Q90 56 118 80 Q94 96 70 76 Z", KC("#4d7fb4", "#fff"));
  s += line(84, 110, 80, 130, 2) + line(98, 110, 102, 130, 2);
  s += line(40, 130, 150, 130, 3);
  return { w: 184, h: 136, svg: s, parts: { beak: [174, 64, "r"], wing: [92, 70, "r"], tail: [12, 76, "l"] } };
}
function monkey() {
  const c = KC("#8a6a4a", "#fff"), f = KC("#e6cfa8", "#fff");
  let s = path("M60 150 Q10 150 20 110 Q28 90 40 104", "none", 'stroke-width="5"');
  s += ell(92, 116, 36, 40, c) + ell(92, 122, 20, 26, f);
  s += circ(92, 52, 30, c) + ell(92, 60, 20, 18, f) + circ(60, 50, 9, c) + circ(124, 50, 9, c);
  s += eye(84, 52) + eye(100, 52) + path("M84 68 q8 6 16 0", "none", 'stroke-width="1.4"');
  s += path("M64 100 Q40 120 50 150", "none", 'stroke-width="9"') + path("M120 100 Q144 120 134 150", "none", 'stroke-width="9"');
  s += rect(68, 150, 18, 8, 4, c) + rect(98, 150, 18, 8, 4, c);
  s += ground(170, 158);
  return { w: 170, h: 162, svg: s, parts: { tail: [20, 112, "l"], face: [112, 62, "r"] } };
}
function rat() {
  const c = KC("#8f8f8f", "#fff");
  let s = path("M40 100 Q8 100 10 70", "none", 'stroke-width="2.4"');
  s += path("M40 104 Q36 64 90 64 Q130 64 150 90 L168 98 Q160 106 146 106 Z", c);
  s += circ(126, 66, 10, c) + eye(140, 84) + circ(168, 98, 2.6, "#000");
  s += line(156, 96, 178, 90, 0.8) + line(156, 99, 178, 102, 0.8);
  s += ground(184, 106);
  return { w: 184, h: 110, svg: s, parts: { ear: [128, 56, "l"], tail: [10, 72, "l"], whiskers: [178, 96, "r"] } };
}

// Food
function maizeCob() {
  let s = path("M40 120 Q60 20 100 14 Q120 60 92 150 Z", KC("#9fd8a5", "#fff"));
  s += path("M60 20 Q100 10 140 30 Q150 80 130 140 Q100 160 70 140 Q54 80 60 20 Z", KC("#f7d44a", "#fff"));
  for (let y = 30; y < 140; y += 11) for (let x = 70; x < 136; x += 12) s += ell(x + ((y / 11) % 2) * 5, y, 5, 4.6, KC("#f2b705", "#fff"), 'stroke-width="0.9"');
  s += path("M150 140 Q130 60 158 20 Q176 60 160 150 Z", KC("#9fd8a5", "#fff"));
  return { w: 180, h: 160, svg: s, parts: { grains: [126, 60, "r"], husk: [160, 120, "r"] } };
}
function banana() {
  const c = KC("#f7d44a", "#fff");
  let s = path("M30 40 Q20 120 120 130 Q170 128 180 110 Q120 110 80 80 Q50 50 44 30 Z", c);
  s += path("M44 30 L38 14 L50 18 Z", KC("#7a5230", "#6a6a6a")) + path("M50 50 Q66 96 140 118", "none", 'stroke-width="1"');
  return { w: 190, h: 140, svg: s, parts: {} };
}
function mango() {
  const shape = "M20 92 Q18 52 70 42 Q140 30 176 62 Q192 86 170 106 Q132 134 70 128 Q22 122 20 92 Z";
  let s = path(shape, KC("#f4b223", "#fff"));
  if (K === COLOR) s += path("M34 70 Q50 46 90 42 Q70 60 60 84 Q44 84 34 70 Z", "#8bc34a", 'stroke="none"');
  s += path(shape, "none") + path("M40 56 Q34 44 36 34", "none", 'stroke-width="3"') + path("M36 36 Q56 16 76 28 Q56 40 36 36 Z", KC("#3c9a40", "#fff"));
  return { w: 196, h: 140, svg: s, parts: {} };
}
function orange() {
  let s = circ(90, 80, 56, KC("#f7931e", "#fff"));
  for (const [x, y] of [[70, 60], [100, 54], [118, 80], [80, 96], [104, 106], [62, 84]]) s += circ(x, y, 1.6, "#000", 'stroke="none"');
  s += path("M90 24 Q92 14 98 10", "none", 'stroke-width="2.4"') + path("M96 14 Q120 2 130 18 Q112 24 96 14 Z", KC("#3c9a40", "#fff"));
  return { w: 180, h: 140, svg: s, parts: {} };
}
function tomato() {
  let s = path("M40 80 Q40 30 90 30 Q140 30 140 80 Q140 130 90 130 Q40 130 40 80 Z", KC("#e53935", "#fff"));
  s += path("M90 32 l-20 -6 l14 10 l-10 10 l16 -8 l16 8 l-10 -10 l14 -10 Z", KC("#3c9a40", "#9a9a9a")) + line(90, 26, 92, 14, 2.4);
  return { w: 180, h: 140, svg: s, parts: {} };
}
function carrot() {
  let s = path("M40 60 Q60 44 150 52 Q60 70 40 60 Z", "none") + path("M30 50 L150 38 Q160 44 150 52 Q100 72 30 70 Q20 60 30 50 Z", KC("#f7931e", "#fff"));
  for (const x of [60, 90, 120]) s += line(x, 46, x + 4, 52, 1);
  s += path("M30 56 Q10 30 4 20 M30 58 Q12 50 2 50 M30 62 Q14 74 6 86", "none", `stroke="${K === COLOR ? "#3c9a40" : "#000"}" stroke-width="3"`);
  return { w: 170, h: 100, svg: s, parts: {} };
}
function cabbage() {
  const g = KC("#9fd8a5", "#fff");
  let s = circ(90, 80, 56, g);
  s += path("M50 60 Q90 20 130 60", "none", 'stroke-width="1.6"') + path("M44 90 Q90 50 136 90", "none", 'stroke-width="1.6"') + path("M60 120 Q90 90 120 120", "none", 'stroke-width="1.6"');
  s += path("M90 26 L90 134", "none", 'stroke-width="1"');
  return { w: 180, h: 140, svg: s, parts: {} };
}
function kale() {
  const g = KC("#3c9a40", "#fff");
  let s = path("M90 130 Q40 110 44 60 Q50 20 90 10 Q130 20 136 60 Q140 110 90 130 Z", g);
  s += line(90, 150, 90, 14, 2.2);
  for (const y of [40, 62, 84, 106]) s += line(90, y + 10, 60, y, 1) + line(90, y + 10, 120, y, 1);
  return { w: 180, h: 152, svg: s, parts: {} };
}
function beans() {
  let s = path("M20 120 Q90 150 160 120 Q150 140 90 146 Q30 140 20 120 Z", KC("#e4e4e4", "#fff"));
  const b = KC("#a0303a", "#9a9a9a");
  for (const [x, y, a] of [[60, 108, 20], [84, 112, -10], [108, 108, 30], [132, 112, 0], [72, 92, -20], [98, 94, 10], [122, 94, -30], [86, 76, 0], [110, 78, 20]]) s += `<ellipse cx="${x}" cy="${y}" rx="13" ry="8" transform="rotate(${a} ${x} ${y})" fill="${b}" stroke="#000" stroke-width="1.4"/>`;
  return { w: 180, h: 152, svg: s, parts: {} };
}
function egg() {
  let s = path("M90 20 Q130 20 136 90 Q136 130 90 132 Q44 130 44 90 Q50 20 90 20 Z", KC("#f3e3c3", "#fff"));
  return { w: 180, h: 140, svg: s, parts: {} };
}
function milk() {
  let s = path("M50 30 L120 30 L112 140 Q110 146 104 146 L66 146 Q60 146 58 140 Z", K.jacket);
  s += path("M54 60 L116 60 L112 140 Q110 144 104 144 L66 144 Q60 144 58 140 Z", "#fff", 'stroke="none"') + path("M50 30 L120 30 L112 140 Q110 146 104 146 L66 146 Q60 146 58 140 Z", "none");
  s += line(54, 60, 116, 60, 1.2);
  return { w: 170, h: 150, svg: s, parts: { milk: [116, 100, "r"], glass: [52, 40, "l"] } };
}
function bread() {
  let s = path("M30 70 Q30 30 70 30 L120 30 Q160 30 160 70 L150 72 L150 130 L40 130 L40 72 Z", KC("#d9a35b", "#fff"));
  s += path("M40 72 L150 72", "none", 'stroke-width="1"');
  for (const x of [70, 95, 120]) s += line(x, 40, x + 8, 56, 1.4);
  return { w: 190, h: 140, svg: s, parts: {} };
}
function sweetPotato() {
  let s = path("M20 80 Q30 40 100 46 Q170 52 166 90 Q160 120 96 118 Q20 116 20 80 Z", KC("#b5654a", "#fff"));
  s += line(166, 88, 182, 90, 2) + line(20, 82, 6, 86, 2);
  for (const [x, y] of [[60, 70], [100, 64], [130, 90], [80, 100]]) s += line(x, y, x + 6, y + 2, 1);
  return { w: 190, h: 140, svg: s, parts: {} };
}
function avocado() {
  let s = path("M90 14 Q120 14 126 60 Q150 90 140 116 Q126 144 90 144 Q54 144 40 116 Q30 90 54 60 Q60 14 90 14 Z", KC("#4b7a2a", "#fff"));
  return { w: 180, h: 150, svg: s, parts: {} };
}
function ugaliPlate() {
  let s = ell(110, 110, 96, 26, "#fff") + ell(110, 106, 76, 18, "#fff");
  s += path("M50 106 Q54 40 110 40 Q166 40 170 106 Z", KC("#fbf3d6", "#fff"));
  s += path("M150 100 Q170 70 196 84 Q186 104 150 100 Z", KC("#3c9a40", "#fff"));
  return { w: 220, h: 140, svg: s, parts: { ugali: [60, 60, "l"], plate: [200, 118, "r"], sukuma: [196, 88, "r"] } };
}
function meat() {
  let s = path("M30 80 Q24 40 80 34 Q150 30 160 70 Q166 116 100 122 Q40 124 30 80 Z", KC("#c0392b", "#fff"));
  s += path("M60 60 Q90 50 120 66 Q100 90 70 80 Z", KC("#f5d0d0", "#e4e4e4")) + circ(130, 86, 10, "#fff");
  return { w: 190, h: 140, svg: s, parts: {} };
}

// People: simple figures drawn from a pose (joint positions), for games, gymnastics, athletics and hygiene.
// j: {h:[x,y] head, n neck, p hip, el, hl (far elbow, hand), er, hr (near), kl, fl (far knee, foot), kr, fr}
function figure(j, props = "") {
  const near = K === COLOR ? "#1f5fbf" : "#000", far = K === COLOR ? "#7aa6d6" : "#9a9a9a";
  const limb = (a, b, c, col) => `<polyline points="${a.join(",")} ${b.join(",")} ${c.join(",")}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
  let s = props;
  s += limb(j.n, j.el, j.hl, far) + limb(j.p, j.kl, j.fl, far);
  s += `<line x1="${j.n[0]}" y1="${j.n[1]}" x2="${j.p[0]}" y2="${j.p[1]}" stroke="${near}" stroke-width="17" stroke-linecap="round"/>`;
  s += limb(j.p, j.kr, j.fr, near) + limb(j.n, j.er, j.hr, near);
  s += `<circle cx="${j.h[0]}" cy="${j.h[1]}" r="13" fill="${near}"/>`;
  return s;
}
const ballAt = (x, y, r = 10) => circ(x, y, r, KC("#f7931e", "#fff"), 'stroke-width="2"');
const P = (o) => ({ h: o.h, n: o.n, p: o.p, el: o.el, hl: o.hl, er: o.er, hr: o.hr, kl: o.kl, fl: o.fl, kr: o.kr, fr: o.fr });
const POSES = {
  standing: { j: { h: [100, 30], n: [100, 52], p: [100, 108], el: [92, 80], hl: [90, 106], er: [108, 80], hr: [110, 106], kl: [94, 140], fl: [92, 170], kr: [106, 140], fr: [108, 170] }, g: 172 },
  stretching: { j: { h: [100, 40], n: [100, 62], p: [100, 112], el: [80, 36], hl: [72, 8], er: [120, 36], hr: [128, 8], kl: [86, 140], fl: [74, 170], kr: [114, 140], fr: [126, 170] }, g: 172 },
  jumping: { j: { h: [100, 24], n: [100, 46], p: [100, 98], el: [78, 30], hl: [70, 8], er: [122, 30], hr: [130, 8], kl: [84, 120], fl: [80, 144], kr: [116, 120], fr: [120, 144] }, g: 172 },
  hopping: { j: { h: [100, 28], n: [100, 50], p: [100, 102], el: [80, 70], hl: [70, 60], er: [120, 70], hr: [130, 60], kl: [92, 134], fl: [96, 158], kr: [124, 118], fr: [118, 138] }, g: 172 },
  skipping: { j: { h: [100, 36], n: [100, 58], p: [100, 110], el: [76, 84], hl: [62, 100], er: [124, 84], hr: [138, 100], kl: [92, 136], fl: [88, 158], kr: [110, 136], fr: [114, 158] }, g: 172,
    props: () => `<path d="M62 100 Q40 190 100 176 Q160 190 138 100" fill="none" stroke="${K === COLOR ? "#c0392b" : "#000"}" stroke-width="2.4"/>` },
  kicking: { j: { h: [80, 30], n: [82, 52], p: [86, 104], el: [64, 74], hl: [50, 92], er: [104, 70], hr: [118, 56], kl: [82, 138], fl: [78, 170], kr: [118, 124], fr: [146, 132] }, g: 172, props: () => ballAt(160, 130) },
  throwing: { j: { h: [96, 30], n: [96, 52], p: [94, 106], el: [116, 70], hl: [134, 76], er: [74, 40], hr: [70, 14], kl: [112, 138], fl: [126, 170], kr: [84, 140], fr: [72, 170] }, g: 172, props: () => ballAt(70, 6) },
  catching: { j: { h: [96, 30], n: [96, 52], p: [96, 106], el: [120, 60], hl: [136, 48], er: [118, 70], hr: [136, 58], kl: [90, 140], fl: [84, 170], kr: [106, 140], fr: [110, 170] }, g: 172, props: () => ballAt(146, 50) },
  dribbling: { j: { h: [92, 32], n: [94, 54], p: [96, 106], el: [80, 80], hl: [70, 96], er: [114, 80], hr: [124, 106], kl: [86, 138], fl: [80, 170], kr: [112, 136], fr: [118, 170] }, g: 172, props: () => ballAt(128, 140) },
  turning: { j: { h: [100, 28], n: [100, 50], p: [100, 104], el: [72, 52], hl: [46, 56], er: [128, 52], hr: [154, 48], kl: [96, 138], fl: [92, 170], kr: [106, 138], fr: [110, 170] }, g: 172,
    props: () => `<path d="M60 160 Q100 186 140 160" fill="none" stroke="#000" stroke-width="2"/><path d="M140 160 l-12 2 l8 8 Z" fill="#000"/>` },
  pushing: { j: { h: [80, 50], n: [88, 70], p: [64, 112], el: [110, 80], hl: [130, 74], er: [112, 88], hr: [130, 84], kl: [56, 144], fl: [36, 170], kr: [84, 140], fr: [88, 170] }, g: 172,
    props: () => rect(130, 40, 50, 130, 2, KC("#e6b979")) },
  pulling: { j: { h: [80, 50], n: [76, 72], p: [52, 120], el: [104, 82], hl: [126, 86], er: [106, 92], hr: [126, 92], kl: [76, 148], fl: [92, 170], kr: [62, 152], fr: [76, 170] }, g: 172,
    props: () => `<line x1="120" y1="90" x2="196" y2="100" stroke="${K === COLOR ? "#a0703a" : "#000"}" stroke-width="4"/>` },
  t_balance: { j: { h: [46, 84], n: [66, 88], p: [124, 92], el: [52, 66], hl: [30, 60], er: [50, 108], hr: [28, 114], kl: [150, 90], fl: [180, 86], kr: [124, 130], fr: [124, 170] }, g: 172 },
  v_balance: { j: { h: [70, 80], n: [80, 100], p: [108, 148], el: [104, 86], hl: [128, 70], er: [104, 96], hr: [130, 80], kl: [128, 112], fl: [150, 80], kr: [132, 114], fr: [156, 84] }, g: 160 },
  swan_balance: { j: { h: [42, 102], n: [60, 116], p: [112, 148], el: [86, 102], hl: [102, 84], er: [90, 108], hr: [106, 90], kl: [142, 128], fl: [166, 104], kr: [144, 132], fr: [170, 110] }, g: 160 },
  crab_balance: { j: { h: [154, 92], n: [140, 100], p: [82, 104], el: [148, 128], hl: [156, 156], er: [140, 130], hr: [146, 156], kl: [56, 78], fl: [40, 156], kr: [66, 80], fr: [52, 156] }, g: 158 },
  forward_roll: { j: { h: [84, 150], n: [92, 130], p: [126, 106], el: [80, 148], hl: [74, 168], er: [100, 150], hr: [96, 168], kl: [150, 132], fl: [150, 168], kr: [156, 134], fr: [160, 168] }, g: 172,
    props: () => rect(20, 168, 170, 6, 2, KC("#7aa6d6", "#d6d6d6")) + `<path d="M150 80 Q110 40 60 100" fill="none" stroke="#000" stroke-width="2"/><path d="M60 100 l2 -14 l10 8 Z" fill="#000"/>` },
  log_roll: { j: { h: [34, 150], n: [52, 150], p: [110, 150], el: [32, 138], hl: [12, 138], er: [32, 146], hr: [12, 146], kl: [140, 150], fl: [172, 150], kr: [140, 154], fr: [172, 154] }, g: 162,
    props: () => `<path d="M80 110 Q100 92 120 110" fill="none" stroke="#000" stroke-width="2"/><path d="M120 110 l-4 -12 l-8 8 Z" fill="#000"/>` },
  side_roll: { j: { h: [60, 130], n: [74, 132], p: [104, 140], el: [80, 112], hl: [74, 96], er: [88, 116], hr: [84, 98], kl: [106, 108], fl: [128, 132], kr: [110, 110], fr: [132, 136] }, g: 158 },
  cartwheel: { j: { h: [100, 140], n: [100, 120], p: [100, 68], el: [76, 136], hl: [64, 158], er: [124, 136], hr: [136, 158], kl: [72, 46], fl: [48, 22], kr: [128, 46], fr: [152, 22] }, g: 162 },
  sprint_start: { j: { h: [140, 104], n: [126, 104], p: [76, 96], el: [130, 132], hl: [132, 156], er: [138, 132], hr: [140, 156], kl: [96, 126], fl: [84, 158], kr: [62, 142], fr: [40, 158] }, g: 160 },
  sprinting: { j: { h: [116, 28], n: [110, 50], p: [96, 100], el: [90, 74], hl: [74, 60], er: [128, 70], hr: [134, 92], kl: [118, 124], fl: [112, 154], kr: [80, 128], fr: [56, 118] }, g: 172 },
  long_jump: { j: { h: [92, 34], n: [94, 56], p: [100, 104], el: [76, 40], hl: [70, 16], er: [116, 40], hr: [124, 16], kl: [128, 116], fl: [156, 118], kr: [132, 112], fr: [160, 112] }, g: 172,
    props: () => rect(10, 160, 180, 12, 0, KC("#e2c27a")) },
  high_jump: { j: { h: [72, 50], n: [84, 64], p: [104, 104], el: [70, 82], hl: [60, 98], er: [100, 78], hr: [118, 70], kl: [128, 82], fl: [150, 62], kr: [100, 138], fr: [110, 160] }, g: 172,
    props: () => line(110, 90, 190, 90, 3) + line(190, 90, 190, 172, 2) },
  front_crawl: { j: { h: [150, 112], n: [134, 116], p: [80, 120], el: [160, 96], hl: [182, 104], er: [120, 132], hr: [100, 140], kl: [56, 118], fl: [32, 110], kr: [56, 126], fr: [32, 132] }, g: 0,
    props: () => `<path d="M0 118 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="${K === COLOR ? "#1f8ac0" : "#000"}" stroke-width="2"/>` },
  breaststroke: { j: { h: [44, 118], n: [60, 120], p: [112, 120], el: [48, 100], hl: [30, 92], er: [48, 136], hr: [30, 144], kl: [140, 100], fl: [160, 116], kr: [140, 140], fr: [160, 124] }, g: 0,
    props: () => `<path d="M0 112 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="${K === COLOR ? "#1f8ac0" : "#000"}" stroke-width="2"/>` },
  chest_pass: { j: { h: [80, 30], n: [80, 52], p: [80, 106], el: [96, 72], hl: [116, 64], er: [100, 70], hr: [118, 60], kl: [70, 140], fl: [58, 170], kr: [94, 140], fr: [104, 170] }, g: 172, props: () => ballAt(146, 58, 12) },
  shooting: { j: { h: [90, 48], n: [94, 70], p: [96, 120], el: [104, 44], hl: [110, 20], er: [114, 46], hr: [118, 22], kl: [90, 146], fl: [88, 172], kr: [104, 146], fr: [108, 172] }, g: 174,
    props: () => ballAt(116, 8, 11) + line(150, 20, 182, 20, 2.4) + line(182, 14, 182, 174, 3) },
  underarm_serve: { j: { h: [78, 32], n: [80, 54], p: [86, 106], el: [96, 86], hl: [104, 110], er: [110, 82], hr: [134, 98], kl: [70, 140], fl: [56, 170], kr: [104, 140], fr: [114, 170] }, g: 172, props: () => ballAt(144, 96) },
  dig_pass: { j: { h: [90, 46], n: [92, 66], p: [80, 112], el: [112, 90], hl: [132, 104], er: [114, 94], hr: [134, 108], kl: [104, 136], fl: [96, 170], kr: [64, 140], fr: [56, 170] }, g: 172, props: () => ballAt(146, 92) },
  batting: { j: { h: [80, 32], n: [82, 54], p: [86, 106], el: [104, 68], hl: [124, 66], er: [108, 72], hr: [126, 72], kl: [72, 140], fl: [62, 170], kr: [104, 140], fr: [114, 170] }, g: 172,
    props: () => `<line x1="124" y1="70" x2="182" y2="44" stroke="${K === COLOR ? "#a0703a" : "#000"}" stroke-width="8" stroke-linecap="round"/>` + ballAt(188, 70, 6) },
  goalkeeping: { j: { h: [100, 50], n: [100, 72], p: [100, 118], el: [76, 52], hl: [66, 32], er: [124, 52], hr: [134, 32], kl: [80, 142], fl: [70, 170], kr: [120, 142], fr: [130, 170] }, g: 172,
    props: () => ballAt(100, 22, 12) + `<polyline points="20,172 20,10 180,10 180,172" fill="none" stroke="#000" stroke-width="3"/>` },
  baton_exchange: { j: { h: [60, 30], n: [62, 52], p: [64, 104], el: [76, 76], hl: [94, 80], er: [50, 72], hr: [36, 60], kl: [76, 136], fl: [72, 170], kr: [52, 132], fr: [34, 156] }, g: 172,
    props: () => figure({ h: [150, 30], n: [148, 52], p: [146, 104], el: [132, 80], hl: [114, 88], er: [162, 72], hr: [176, 60], kl: [160, 134], fl: [176, 156], kr: [136, 136], fr: [132, 170] }) + rect(94, 82, 22, 7, 3, KC("#f0b429")) },
  washing_hands: { j: { h: [70, 30], n: [72, 52], p: [74, 108], el: [94, 78], hl: [120, 98], er: [98, 82], hr: [124, 102], kl: [70, 140], fl: [68, 170], kr: [80, 140], fr: [82, 170] }, g: 172,
    props: () => rect(110, 30, 34, 44, 4, K.metal) + rect(124, 74, 6, 10, 1, K.metalDark) + `<path d="M127 86 q-3 6 0 9 q3 -3 0 -9 M122 112 q-3 6 0 9 q3 -3 0 -9" fill="${K.liquid}" stroke="#000"/>` + ell(124, 134, 28, 7, KC("#4aa3df", "#fff")) },
  brushing_teeth: { j: { h: [96, 30], n: [96, 52], p: [96, 108], el: [116, 70], hl: [108, 36], er: [80, 78], hr: [82, 104], kl: [90, 140], fl: [88, 170], kr: [102, 140], fr: [104, 170] }, g: 172,
    props: () => "" },
  sweeping: { j: { h: [80, 40], n: [84, 62], p: [76, 112], el: [100, 80], hl: [112, 96], er: [104, 90], hr: [118, 108], kl: [72, 142], fl: [66, 170], kr: [90, 142], fr: [96, 170] }, g: 172,
    props: () => line(100, 70, 150, 160, 3) + path("M136 150 L170 150 L178 172 L128 172 Z", KC("#c8a24a")) },
};
const pose = (name) => () => {
  const p = POSES[name];
  let s = figure(P(p.j), p.props ? p.props() : "");
  if (name === "brushing_teeth") s += line(112, 30, 98, 32, 3) + rect(96, 28, 6, 6, 1, "#fff");
  if (p.g) s += ground(200, p.g);
  return { w: 200, h: (p.g || 150) + 4, svg: s, parts: {} };
};

const sign = (id) => () => ({ w: 120, h: 120, svg: SIGNS[id][1](), parts: {} });
// ---------------- batch F: computer hardware (Pre-Technical Studies 7, 1.3 and 4.2) ----------------
const dark = () => (K === COLOR ? "#3a3f47" : "#fff");
const pale = () => (K === COLOR ? "#e9edf2" : "#fff");

function monitor() {
  let s = rect(10, 10, 180, 120, 6, dark()) + rect(20, 20, 160, 98, 2, K === COLOR ? "#bfe0f7" : "#fff");
  s += path("M36 40 L70 40 M36 52 L110 52 M36 64 L96 64", "none", 'stroke-width="1"');
  s += circ(180, 124, 2.6, K === COLOR ? "#3fbf5f" : "#fff", 'stroke-width="1"');
  s += path("M90 130 L110 130 L114 152 L86 152 Z", dark()) + rect(56, 152, 88, 10, 4, dark());
  return { w: 200, h: 166, svg: s, parts: { screen: [150, 34, "r"], frame: [12, 76, "l"], power_button: [182, 124, "r"], stand: [112, 142, "r"], base: [58, 157, "l"] } };
}

function keyboard() {
  let s = path("M150 10 Q150 0 176 0 L196 0", "none", 'stroke-width="2.4"') + rect(10, 10, 280, 92, 8, pale());
  for (let x = 20; x <= 254; x += 18) s += rect(x, 18, 15, 9, 2, "#fff", 'stroke-width="1"');
  for (const [y, n] of [[32, 14], [48, 14], [64, 14]]) for (let i = 0; i < n; i++) s += rect(20 + i * 18, y, 15, 13, 2, "#fff", 'stroke-width="1"');
  s += rect(20, 80, 60, 13, 2, "#fff", 'stroke-width="1"') + rect(86, 80, 120, 13, 2, "#fff", 'stroke-width="1"') + rect(212, 80, 60, 13, 2, "#fff", 'stroke-width="1"');
  s += rect(272, 32, 10, 45, 2, "#fff", 'stroke-width="1"');
  return { w: 300, h: 108, svg: s, parts: { function_keys: [21, 22, "l"], letter_keys: [21, 54, "l"], enter_key: [282, 56, "r"], space_bar: [180, 92, "r"], cable: [196, 1, "r"] } };
}

function mouse() {
  let s = path("M55 32 Q55 10 78 4", "none", 'stroke-width="2.4"');
  s += path("M55 30 Q100 30 100 90 Q100 160 55 160 Q10 160 10 90 Q10 30 55 30 Z", pale());
  s += path("M12 82 Q55 94 98 82", "none", 'stroke-width="1.2"') + line(55, 30, 55, 88, 1.2) + rect(50, 42, 10, 22, 4, dark());
  return { w: 110, h: 166, svg: s, parts: { left_button: [30, 60, "l"], scroll_wheel: [60, 50, "r"], right_button: [84, 66, "r"], body: [96, 130, "r"], cable: [77, 5, "r"] } };
}

function systemUnit() {
  let s = rect(20, 10, 84, 182, 5, dark()) + rect(30, 24, 64, 13, 1, pale()) + rect(30, 42, 64, 13, 1, pale());
  s += circ(62, 78, 8, pale()) + circ(62, 96, 3, pale()) + rect(46, 112, 9, 5, 1, "#fff", 'stroke-width="1"') + rect(69, 112, 9, 5, 1, "#fff", 'stroke-width="1"');
  for (let y = 140; y <= 178; y += 6) s += line(36, y, 88, y, 1.2);
  return { w: 124, h: 198, svg: s, parts: { optical_drive: [94, 30, "r"], power_button: [54, 78, "l"], reset_button: [65, 96, "r"], usb_ports: [74, 115, "r"], air_vents: [36, 160, "l"], case: [104, 186, "r"] } };
}

function printer() {
  let s = path("M48 52 L62 8 L158 8 L172 52", pale()) + path("M70 14 L150 14 L160 48 L60 48 Z", "#fff", 'stroke-width="1.2"');
  for (const y of [24, 32, 40]) s += line(78 - (y - 14) * 0.3, y, 142 + (y - 14) * 0.3, y, 1);
  s += rect(10, 50, 200, 72, 8, pale()) + line(44, 108, 176, 108, 2.4) + rect(156, 64, 40, 18, 3, "#fff", 'stroke-width="1.2"');
  s += circ(166, 73, 3, "#fff", 'stroke-width="1"') + circ(178, 73, 3, "#fff", 'stroke-width="1"') + circ(188, 73, 2.4, K === COLOR ? "#3fbf5f" : "#fff", 'stroke-width="1"');
  s += path("M40 122 L180 122 L194 142 L26 142 Z", pale());
  return { w: 220, h: 148, svg: s, parts: { paper_tray: [160, 24, "r"], paper: [74, 36, "l"], control_panel: [196, 73, "r"], paper_slot: [46, 108, "l"], output_tray: [30, 138, "l"] } };
}

function flashDisk() {
  let s = rect(14, 22, 50, 26, 2, K.metal) + rect(24, 28, 9, 6, 1, dark(), 'stroke-width="1"') + rect(44, 28, 9, 6, 1, dark(), 'stroke-width="1"');
  s += rect(60, 14, 124, 42, 12, K === COLOR ? "#2f6fb5" : "#fff") + circ(168, 35, 6) + circ(146, 35, 2.6, K === COLOR ? "#f0b429" : "#fff", 'stroke-width="1"');
  return { w: 196, h: 70, svg: s, parts: { usb_connector: [16, 35, "l"], body: [110, 56, "r"], light: [146, 35, "r"], key_ring_hole: [174, 35, "r"] } };
}

function scanner() {
  let s = path("M40 50 L58 8 L206 8 L196 50", pale()) + rect(10, 70, 200, 44, 6, pale());
  s += path("M10 70 L36 50 L196 50 L210 70 Z", pale()) + path("M30 66 L48 54 L188 54 L198 66 Z", K === COLOR ? "#bfe0f7" : "#fff", 'stroke-width="1.2"');
  s += circ(30, 92, 4.5, "#fff") + line(150, 92, 192, 92, 1.2);
  return { w: 220, h: 120, svg: s, parts: { lid: [150, 8, "r"], glass: [180, 60, "r"], button: [26, 92, "l"], body: [210, 104, "r"] } };
}

function speakers() {
  let s = path("M80 124 Q90 138 100 124", "none", 'stroke-width="2"');
  for (const x of [10, 100]) {
    s += rect(x, 10, 70, 132, 6, dark()) + circ(x + 35, 42, 12, pale()) + circ(x + 35, 42, 4, "#fff");
    s += circ(x + 35, 96, 26, pale()) + circ(x + 35, 96, 9, "#fff");
  }
  return { w: 180, h: 150, svg: s, parts: { tweeter: [33, 42, "l"], speaker_cone: [19, 96, "l"], cabinet: [168, 128, "r"], cable: [90, 131, "r"] } };
}

function microphone() {
  let s = path("M60 158 Q60 190 92 194", "none", 'stroke-width="2.4"');
  s += path("M44 76 L76 76 L70 160 L50 160 Z", dark()) + rect(55, 100, 10, 18, 3, pale());
  s += rect(34, 10, 52, 68, 26, K.metal);
  for (const y of [26, 38, 50, 62]) s += line(38, y, 82, y, 1);
  for (const x of [48, 60, 72]) s += line(x, 14, x, 74, 1);
  return { w: 120, h: 198, svg: s, parts: { mesh_head: [86, 40, "r"], switch: [55, 109, "l"], handle: [73, 132, "r"], cable: [92, 194, "r"] } };
}

function webcam() {
  let s = path("M44 88 L96 88 L108 112 L32 112 Z", dark()) + rect(62, 80, 16, 12, 2, dark());
  s += circ(70, 46, 40, dark()) + circ(70, 46, 20, pale()) + circ(70, 46, 9, K === COLOR ? "#1f2a44" : "#9a9a9a") + circ(98, 24, 3.2, K === COLOR ? "#3fbf5f" : "#fff", 'stroke-width="1"');
  return { w: 140, h: 118, svg: s, parts: { lens: [79, 46, "r"], light: [100, 22, "r"], body: [32, 50, "l"], clip: [34, 108, "l"] } };
}

// ---------------- batch F: weather instruments (Social Studies 7, 4.5) ----------------
const groundHatch = (x0, x1, y) => {
  let s = line(x0, y, x1, y, 1.8);
  for (let x = x0 + 4; x < x1; x += 10) s += line(x, y + 2, x - 8, y + 12, 1);
  return s;
};

function rainGauge() {
  let s = rect(40, 20, 80, 192, 3, "#fff");
  s += path("M42 30 L118 30 L86 72 L86 98 L74 98 L74 72 Z", K.metal);
  s += path("M66 98 L66 110 Q50 114 50 128 L50 204 L110 204 L110 128 Q110 114 94 110 L94 98", "#fff");
  s += shade("M51 172 L109 172 L109 203 L51 203 Z", liq({})) + line(51, 172, 109, 172, 1.2);
  s += groundHatch(0, 40, 142) + groundHatch(120, 160, 142);
  return { w: 160, h: 214, svg: s, parts: { funnel: [100, 40, "r"], outer_case: [120, 80, "r"], collecting_bottle: [50, 150, "l"], rain_water: [100, 188, "r"], ground_level: [6, 142, "l"] } };
}

function windVane() {
  let s = line(110, 64, 110, 226, 3) + rect(96, 222, 28, 8, 2, K.metal);
  s += line(50, 124, 170, 124, 2) + line(82, 144, 138, 104, 2);
  for (const [x, y, t] of [[146, 96, "N"], [74, 154, "S"], [182, 124, "E"], [38, 124, "W"]]) s += text(x, y, t, "middle", 'font-weight="bold"');
  s += line(40, 60, 186, 60, 3) + path("M200 60 L178 48 L178 72 Z", K === COLOR ? "#000" : "#000") + path("M18 36 L58 52 L58 68 L18 84 Z", K.metal);
  s += circ(110, 60, 5, K.metalDark);
  return { w: 214, h: 232, svg: s, parts: { arrow_head: [200, 60, "r"], tail: [20, 60, "l"], pivot: [110, 55, "r"], compass_points: [146, 96, "r"], pole: [110, 190, "l"] } };
}

function windsock() {
  let s = line(30, 18, 30, 224, 3) + groundHatch(0, 80, 224);
  const top = (x) => 30 + ((x - 36) * 16) / 164, bot = (x) => 80 - ((x - 36) * 16) / 164;
  for (let i = 0; i < 5; i++) {
    const a = 36 + (i * 164) / 5, b = 36 + ((i + 1) * 164) / 5;
    s += path(`M${r1(a)} ${r1(top(a))} L${r1(b)} ${r1(top(b))} L${r1(b)} ${r1(bot(b))} L${r1(a)} ${r1(bot(a))} Z`, i % 2 ? "#fff" : K === COLOR ? "#f28c28" : "#bdbdbd");
  }
  s += ell(36, 55, 6, 25, "none") + ell(200, 55, 3, 9, "#fff");
  return { w: 210, h: 236, svg: s, parts: { ring: [30, 36, "l"], sock: [150, 40, "r"], open_end: [202, 55, "r"], pole: [30, 170, "l"] } };
}

function stevensonScreen() {
  let s = groundHatch(10, 190, 226) + line(56, 140, 52, 226, 3) + line(144, 140, 148, 226, 3);
  s += rect(40, 44, 120, 98, 2, "#fff");
  for (let y = 52; y <= 132; y += 8) s += line(46, y, 154, y, 1);
  s += line(100, 44, 100, 142, 1.4) + circ(108, 94, 2.6, K.metalDark, 'stroke-width="1"');
  s += path("M30 46 L100 14 L170 46 Z", "#fff");
  s += line(184, 142, 184, 226, 1) + path("M184 142 L180 150 L188 150 Z", "#000") + path("M184 226 L180 218 L188 218 Z", "#000") + text(188, 186, "1.2 m", "start", 'font-size="12"');
  return { w: 222, h: 236, svg: s, parts: { roof: [64, 30, "l"], louvres: [154, 70, "r"], door: [100, 120, "r"], legs: [54, 190, "l"] } };
}

// ---------------- batch F: teeth, flower, leaf and cells (Science 8 and 9, Science and Technology 5) ----------------
const TOOTH = () => (K === COLOR ? "#fffdf6" : "#fff");
const gumLine = (x0, x1, y) => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#000" stroke-width="1" stroke-dasharray="4 3"/>`;

function incisor() {
  const s = path("M20 20 L60 20 Q63 60 56 82 L50 148 Q40 158 30 148 L24 82 Q17 60 20 20 Z", TOOTH()) + gumLine(10, 70, 82);
  return { w: 80, h: 160, svg: s, parts: { chisel_edge: [22, 20, "l"], crown: [60, 50, "r"], gum_level: [12, 82, "l"], root: [52, 120, "r"] } };
}
function canine() {
  const s = path("M40 8 L58 40 Q61 68 55 84 L48 150 Q40 160 32 150 L25 84 Q19 68 22 40 Z", TOOTH()) + gumLine(10, 70, 84);
  return { w: 80, h: 160, svg: s, parts: { pointed_cusp: [40, 8, "l"], crown: [59, 54, "r"], gum_level: [12, 84, "l"], root: [51, 120, "r"] } };
}
function premolar() {
  const s = path("M16 44 Q20 20 32 28 Q40 34 48 28 Q60 20 64 44 L62 82 L58 86 L56 150 Q50 158 46 150 L42 98 Q40 94 38 98 L34 150 Q30 158 24 150 L22 86 L18 82 Z", TOOTH()) + gumLine(8, 72, 84);
  return { w: 80, h: 160, svg: s, parts: { cusps: [32, 28, "l"], crown: [63, 60, "r"], gum_level: [10, 84, "l"], two_roots: [55, 124, "r"] } };
}
function molar() {
  const s = path("M12 46 Q14 24 28 30 Q36 36 42 28 Q50 20 58 28 Q64 36 72 30 Q86 24 88 46 L86 84 L80 88 L76 150 Q70 158 66 150 L60 98 Q50 90 40 98 L34 150 Q30 158 24 150 L20 88 L14 84 Z", TOOTH()) + gumLine(4, 96, 86);
  return { w: 100, h: 160, svg: s, parts: { cusps: [50, 22, "l"], crown: [87, 62, "r"], gum_level: [6, 86, "l"], roots: [75, 124, "r"] } };
}

function toothSection() {
  const bone = K === COLOR ? "#efe3c8" : "#ececec", gum = K === COLOR ? "#f4b6b6" : "#dcdcdc", pulp = K === COLOR ? "#f28b82" : "#cfcfcf";
  let s = path("M10 150 L190 150 L190 250 L10 250 Z", bone);
  for (const [x, y] of [[30, 180], [40, 220], [160, 176], [170, 222], [150, 240], [24, 240]]) s += circ(x, y, 3, "none", 'stroke-width="1"');
  s += path("M10 108 Q44 104 56 120 L60 150 L10 150 Z", gum) + path("M190 108 Q156 104 144 120 L140 150 L190 150 Z", gum);
  s += path("M52 70 Q50 30 76 34 Q88 38 100 30 Q112 38 124 34 Q150 30 148 70 L144 120 L136 230 Q128 242 118 230 L108 160 Q100 152 92 160 L82 230 Q72 242 64 230 L56 120 Z", TOOTH());
  s += path("M61 120 L59 72 Q59 44 78 46 Q88 50 100 42 Q112 50 122 46 Q141 44 141 72 L139 120", "none", 'stroke-width="1.2"');
  s += path("M78 72 Q100 62 122 72 L120 130 L114 212 Q112 218 110 212 L104 150 Q100 144 96 150 L90 212 Q88 218 86 210 L80 130 Z", pulp);
  s += path("M88 212 L84 248 M112 212 L116 248", "none", `stroke-width="1.6" stroke="${K === COLOR ? "#c0392b" : "#000"}"`);
  return { w: 200, h: 254, svg: s, parts: { enamel: [54, 62, "l"], dentine: [68, 100, "l"], gum: [22, 128, "l"], pulp_cavity: [112, 100, "r"], cement: [140, 190, "r"], jaw_bone: [176, 206, "r"], blood_vessels_and_nerves: [115, 244, "r"] } };
}

function flowerSection() {
  const petal = K === COLOR ? "#f7b2c8" : "#fff", green = K === COLOR ? "#9fd08a" : "#fff", anther = K === COLOR ? "#f0b429" : "#d6d6d6";
  let s = rect(124, 210, 12, 66, 3, green);
  s += path("M100 196 L160 196 Q156 214 136 216 L124 216 Q104 214 100 196 Z", green);
  s += path("M106 200 Q70 204 56 182 Q86 186 110 192 Z", green) + path("M154 200 Q190 204 204 182 Q174 186 150 192 Z", green);
  s += path("M110 194 Q44 178 32 96 Q76 112 116 182 Z", petal) + path("M150 194 Q216 178 228 96 Q184 112 144 182 Z", petal);
  s += line(114, 190, 92, 112, 1.6) + line(146, 190, 168, 112, 1.6);
  s += `<ellipse cx="90" cy="102" rx="6" ry="12" fill="${anther}" ${attrs()}/><ellipse cx="170" cy="102" rx="6" ry="12" fill="${anther}" ${attrs()}/>`;
  s += ell(130, 180, 21, 20, green) + circ(124, 172, 4, "#fff", 'stroke-width="1"') + circ(136, 180, 4, "#fff", 'stroke-width="1"') + circ(124, 189, 4, "#fff", 'stroke-width="1"');
  s += rect(127, 82, 6, 80, 2, green) + ell(130, 78, 13, 7, green);
  return {
    w: 260, h: 280, svg: s,
    parts: { stigma: [143, 78, "r"], style: [133, 120, "r"], ovary: [151, 178, "r"], ovule: [136, 180, "r"], anther: [84, 102, "l"], filament: [104, 154, "l"], petal: [40, 112, "l"], sepal: [60, 184, "l"], receptacle: [102, 202, "l"], flower_stalk: [124, 250, "l"] },
  };
}

function leafOutside() {
  const green = K === COLOR ? "#b7dfa0" : "#fff";
  let s = path("M97 218 L103 218 L104 268 Q100 272 96 268 Z", green);
  s += path("M100 14 Q170 70 160 150 Q150 200 100 220 Q50 200 40 150 Q30 70 100 14 Z", green);
  s += path("M100 16 L100 218", "none", 'stroke-width="2.4"');
  for (const [y, ex, ey] of [[60, 28, 44], [90, 40, 70], [120, 48, 100], [150, 48, 132], [180, 36, 166], [204, 22, 192]]) {
    s += path(`M100 ${y} Q${100 + ex * 0.6} ${y - 4} ${100 + ex} ${ey}`, "none", 'stroke-width="1.2"') + path(`M100 ${y} Q${100 - ex * 0.6} ${y - 4} ${100 - ex} ${ey}`, "none", 'stroke-width="1.2"');
  }
  return { w: 200, h: 274, svg: s, parts: { apex: [100, 14, "r"], margin: [161, 140, "r"], lamina: [56, 150, "l"], midrib: [100, 80, "r"], vein: [76, 112, "l"], petiole: [101, 250, "r"] } };
}

function plantCell() {
  const wall = K === COLOR ? "#cfe8b0" : "#fff", cyto = K === COLOR ? "#f3f9ec" : "#fff", vac = K === COLOR ? "#d8ecfa" : "#fff", nuc = K === COLOR ? "#c9a6e6" : "#d6d6d6", chl = K === COLOR ? "#5aa64a" : "#9a9a9a";
  let s = rect(10, 10, 220, 180, 14, wall) + rect(19, 19, 202, 162, 10, cyto, 'stroke-width="1.2"');
  s += rect(74, 38, 104, 116, 34, vac);
  s += circ(46, 60, 18, nuc) + circ(50, 56, 4.5, "#000", 'stroke-width="1"');
  for (const [x, y] of [[42, 118], [44, 158], [198, 50], [200, 100], [198, 150], [124, 168], [118, 28]]) s += ell(x, y, 11, 6, chl, 'stroke-width="1.2"') + line(x - 6, y, x + 6, y, 0.8);
  return { w: 240, h: 200, svg: s, parts: { cell_wall: [14, 92, "l"], cell_membrane: [221, 76, "r"], cytoplasm: [36, 94, "l"], nucleus: [32, 60, "l"], vacuole: [160, 120, "r"], chloroplast: [211, 150, "r"] } };
}

function animalCell() {
  const cyto = K === COLOR ? "#fdeee0" : "#fff", nuc = K === COLOR ? "#c9a6e6" : "#d6d6d6";
  let s = path("M30 60 Q40 14 110 18 Q190 20 196 80 Q204 150 120 164 Q40 170 26 120 Q20 90 30 60 Z", cyto);
  s += circ(112, 88, 26, nuc) + circ(118, 82, 6, "#000", 'stroke-width="1"');
  for (const [x, y] of [[60, 126], [164, 60]]) s += circ(x, y, 7, "#fff", 'stroke-width="1.2"');
  for (const [x, y] of [[56, 70], [80, 140], [150, 130], [176, 104], [90, 40], [140, 36], [44, 100]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#000"/>`;
  return { w: 220, h: 176, svg: s, parts: { cell_membrane: [197, 84, "r"], cytoplasm: [56, 84, "l"], nucleus: [134, 96, "r"], small_vacuole: [54, 126, "l"] } };
}

// ---------------- batch G: body systems, leaf section, chloroplast, ferns and mosses ----------------
// A soft tube (gut, ureter, blood vessel): a black outline with a coloured core.
const organ = (d, w, fill) =>
  `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w - 3.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
const qpt = (p0, p1, p2, t) => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
const qtan = (p0, p1, p2, t) => { const x = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), y = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]); const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const rell = (cx, cy, rx, ry, deg, fill, extra = "") => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(${r1(deg)} ${r1(cx)} ${r1(cy)})" fill="${fill}" ${attrs(extra)}/>`;

function digestiveSystem() {
  const gut = KC("#f6c1a8"), colon = KC("#eeb48f", "#e4e4e4");
  let s = path("M100 6 Q120 0 140 6 L142 26 Q120 34 98 26 Z", KC("#f4a6a0"));
  s += organ("M120 30 L122 112", 12, gut);
  s += organ("M66 292 L62 204 L190 204 L192 282 Q180 300 136 302 L132 322", 20, colon) + organ("M62 300 L68 316", 7, colon);
  s += organ("M120 186 Q104 196 112 214 L160 216 Q172 223 160 230 L92 230 Q80 237 92 244 L160 244 Q172 251 160 258 L92 258 Q80 265 92 272 L150 272 Q166 280 150 288 L80 290", 10, gut);
  s += path("M44 108 Q92 90 134 106 Q132 132 112 142 Q72 152 46 142 Q32 126 44 108 Z", KC("#b5654a", "#e4e4e4")) + ell(100, 146, 7, 9, KC("#7bb35a", "#d6d6d6"));
  s += path("M120 110 Q150 98 178 116 Q198 140 182 170 Q162 192 132 182 Q118 176 120 168 Q148 170 158 152 Q164 136 148 130 Q132 126 120 128 Z", KC("#f4a6a0"));
  s += path("M120 190 Q150 180 184 184 Q190 192 178 196 Q150 196 122 198 Z", KC("#f7d78a", "#fff"));
  return {
    w: 214, h: 326, svg: s,
    parts: { mouth: [142, 16, "r"], gullet: [122, 70, "r"], liver: [44, 124, "l"], gall_bladder: [94, 148, "l"], stomach: [188, 140, "r"], pancreas: [186, 190, "r"], small_intestine: [126, 251, "r"], large_intestine: [196, 244, "r"], appendix: [66, 314, "l"], rectum: [170, 296, "r"], anus: [132, 322, "l"] },
  };
}

function urinarySystem() {
  const kid = KC("#c0634f", "#e4e4e4"), urine = KC("#f7e38a", "#fff");
  let s = organ("M104 14 L104 214", 9, KC("#d7263d", "#9a9a9a")) + organ("M118 14 L118 214", 9, KC("#3f6fd8", "#d6d6d6"));
  s += organ("M72 80 L104 80", 6, KC("#d7263d", "#9a9a9a")) + organ("M148 80 L118 80", 6, KC("#3f6fd8", "#d6d6d6"));
  const bean = "M40 40 Q18 72 40 112 Q60 128 76 106 Q64 92 72 76 Q64 60 76 46 Q60 24 40 40 Z";
  s += path(bean, kid) + `<g transform="translate(222 0) scale(-1 1)">${path(bean, kid)}</g>`;
  s += organ("M72 96 Q86 150 98 194", 6, urine) + organ("M150 96 Q136 150 124 194", 6, urine);
  s += path("M80 190 Q111 176 142 190 Q150 222 122 234 L100 234 Q72 222 80 190 Z", urine) + organ("M111 234 L111 256", 6, urine);
  return { w: 222, h: 262, svg: s, parts: { kidney: [30, 76, "l"], blood_vessels: [118, 20, "r"], ureter: [84, 150, "l"], bladder: [146, 210, "r"], urethra: [111, 254, "r"] } };
}

function skinSection() {
  const epi = KC("#f3d2b5"), der = KC("#fbe9dc"), fat = KC("#fff3b0", "#fff"), red = K === COLOR ? "#d7263d" : "#000";
  let s = rect(20, 30, 220, 26, 0, epi) + rect(20, 56, 220, 124, 0, der) + rect(20, 180, 220, 60, 0, fat);
  for (let x = 24; x < 240; x += 8) s += line(x, 30, x + 4, 36, 0.8);
  for (const [x, y] of [[40, 200], [62, 220], [36, 228], [120, 204], [150, 226], [208, 200], [226, 224], [178, 214], [100, 226]]) s += circ(x, y, 9, "#fff", 'stroke-width="1"');
  s += path("M72 56 L74 190 Q80 204 88 190 L90 56", "#fff") + ell(81, 188, 8, 7, KC("#c0634f", "#bdbdbd")) + line(81, 186, 79, 4, 3);
  s += ell(100, 104, 10, 7, KC("#f7d78a", "#e4e4e4")) + line(90, 126, 122, 62, 2.6);
  s += path("M180 150 Q172 130 180 110 Q188 90 180 70 Q172 50 180 31", "none", 'stroke-width="1.6"') + path("M176 30 L180 36 L184 30", "none", 'stroke-width="1.2"');
  s += path("M172 154 q8 -14 16 0 q-8 14 -16 0 m4 6 q8 -14 16 0 q-8 14 -16 0 m-10 -2 q8 -14 16 0 q-8 14 -16 0", KC("#bfe0f7"), 'stroke-width="1.2"');
  s += `<path d="M134 172 L134 84 Q144 64 154 84 L154 172" fill="none" stroke="${red}" stroke-width="2.2"/>`;
  s += path("M214 172 L214 110 M214 110 L206 98 M214 110 L222 98", "none", 'stroke-width="1.6"');
  return {
    w: 260, h: 244, svg: s,
    parts: { hair: [80, 10, "l"], epidermis: [20, 44, "l"], dermis: [20, 120, "l"], fat_layer: [20, 210, "l"], hair_follicle: [73, 150, "l"], sebaceous_gland: [110, 104, "r"], sweat_pore: [182, 32, "r"], sweat_duct: [184, 90, "r"], sweat_gland: [190, 158, "r"], blood_vessels: [154, 130, "r"], nerve_ending: [214, 110, "r"] },
  };
}

// Front view of the female reproductive system, as drawn in school science books.
function femaleReproductive() {
  const wall = KC("#f2b6b6", "#e4e4e4"), ov = KC("#f7d78a", "#fff");
  // Oviducts: from the top corners of the uterus out and down to the funnels beside the ovaries.
  let s = organ("M122 84 Q96 64 72 66 Q46 70 44 98", 9, wall) + organ("M178 84 Q204 64 228 66 Q254 70 256 98", 9, wall);
  const funnel = (x, d) => path(`M${x - 14 * d} 96 L${x + 12 * d} 96 L${x + 16 * d} 114 Q${x + 9 * d} 108 ${x + 6 * d} 118 Q${x} 108 ${x - 4 * d} 118 Q${x - 8 * d} 108 ${x - 14 * d} 116 Z`, wall);
  s += funnel(44, 1) + funnel(256, -1);
  s += ell(84, 118, 22, 13, ov) + ell(216, 118, 22, 13, ov);
  s += line(100, 108, 112, 92, 1.4) + line(200, 108, 188, 92, 1.4);
  // Uterus with its thick wall and the space inside, narrowing to the cervix.
  s += path("M118 72 Q150 58 182 72 Q190 120 166 168 L134 168 Q110 120 118 72 Z", wall);
  s += path("M134 84 Q150 80 166 84 Q160 124 152 160 L148 160 Q140 124 134 84 Z", "#fff");
  s += rect(136, 166, 28, 12, 4, wall);
  s += path("M138 178 L162 178 L166 248 L134 248 Z", wall) + path("M146 178 L154 178 L156 248 L144 248 Z", "#fff");
  return { w: 300, h: 256, svg: s, parts: { ovary: [84, 131, "l"], oviduct: [66, 66, "l"], funnel: [40, 112, "l"], uterus: [178, 140, "r"], uterus_lining: [146, 132, "l"], cervix: [164, 172, "r"], vagina: [164, 228, "r"] } };
}

// Front view of the male reproductive system, as drawn in school science books.
function maleReproductive() {
  const tube = KC("#9fc5e8", "#e4e4e4"), gland = KC("#f7d78a", "#fff"), bl = KC("#fbe9a0", "#fff"), sk = KC("#f2c9a8", "#fff");
  let s = path("M112 24 Q150 8 188 24 Q202 60 184 86 L116 86 Q98 60 112 24 Z", bl);
  // Seminal vesicles behind the bladder, the prostate gland below it.
  s += path("M100 70 Q84 60 90 44 Q100 40 106 54 Q112 66 118 82 Z", gland) + path("M200 70 Q216 60 210 44 Q200 40 194 54 Q188 66 182 82 Z", gland);
  s += ell(150, 100, 26, 16, gland);
  // Sperm ducts: from each testis up, over the bladder side and down into the prostate.
  s += organ("M100 182 Q62 150 72 100 Q80 66 100 92 Q114 108 136 100", 6, tube) + organ("M200 182 Q238 150 228 100 Q220 66 200 92 Q186 108 164 100", 6, tube);
  // Scrotum with the two testes and the coiled tubes (epididymis) on top of them.
  s += path("M86 176 Q78 238 116 242 Q140 244 150 232 Q160 244 184 242 Q222 238 214 176 Q186 160 150 172 Q114 160 86 176 Z", sk);
  s += ell(112, 206, 18, 22, "#fff") + ell(188, 206, 18, 22, "#fff");
  s += path("M96 186 q6 -8 12 0 q6 -8 12 0 q6 -8 10 0", "none", 'stroke-width="1.4"') + path("M174 186 q6 -8 12 0 q6 -8 12 0 q6 -8 10 0", "none", 'stroke-width="1.4"');
  // The penis hangs in front, between the testes; the urethra runs down through it.
  s += path("M138 112 L162 112 L162 240 Q162 258 150 258 Q138 258 138 240 Z", sk) + organ("M150 86 L150 250", 6, tube);
  return { w: 300, h: 262, svg: s, parts: { bladder: [150, 36, "r"], seminal_vesicle: [210, 50, "r"], prostate_gland: [174, 100, "r"], sperm_duct: [234, 130, "r"], urethra: [150, 150, "r"], epididymis: [196, 182, "r"], penis: [162, 236, "r"], testis: [110, 210, "l"], scrotum: [84, 196, "l"] } };
}

function leafSection() {
  const g = KC("#cfe8b0"), chl = KC("#3f8f3a", "#6a6a6a"), cut = KC("#eef6d8", "#fff");
  let s = rect(10, 10, 280, 5, 0, cut, 'stroke-width="1"');
  for (let x = 10; x < 290; x += 20) s += rect(x, 15, 20, 18, 3, "#fff", 'stroke-width="1.2"');
  for (let x = 12; x < 288; x += 17) {
    s += rect(x, 35, 15, 48, 6, g, 'stroke-width="1.2"');
    for (const y of [44, 56, 68, 78]) s += `<circle cx="${x + 5 + ((y / 6) % 2) * 4}" cy="${y}" r="2.2" fill="${chl}"/>`;
  }
  s += circ(150, 118, 24, KC("#f3e6c8", "#fff")) + circ(150, 118, 13, "#fff", 'stroke-width="1"');
  for (const [x, y] of [[144, 112], [154, 112], [149, 122]]) s += circ(x, y, 3.4, "#fff", 'stroke-width="0.8"');
  for (const [r, y] of [[0, 98], [1, 122], [0, 142]]) {
    for (let x = 24 + r * 15; x < 282; x += 30) {
      if (Math.hypot(x - 150, y - 118) < 38 || Math.hypot(x - 215, y - 140) < 18) continue;
      s += ell(x, y, 11, 9, g, 'stroke-width="1.2"') + `<circle cx="${x - 3}" cy="${y - 2}" r="2" fill="${chl}"/><circle cx="${x + 4}" cy="${y + 2}" r="2" fill="${chl}"/>`;
    }
  }
  for (let x = 10; x < 290; x += 20) if (x < 196 || x > 232) s += rect(x, 152, 20, 16, 3, "#fff", 'stroke-width="1.2"');
  s += ell(207, 160, 7, 8, g, 'stroke-width="1.2"') + ell(223, 160, 7, 8, g, 'stroke-width="1.2"');
  s += rect(10, 168, 280, 4, 0, cut, 'stroke-width="1"');
  return {
    w: 300, h: 176, svg: s,
    parts: { cuticle: [290, 12, "r"], upper_epidermis: [290, 24, "r"], palisade_layer: [290, 58, "r"], spongy_layer: [290, 120, "r"], vein: [126, 118, "l"], air_space: [215, 140, "r"], guard_cell: [201, 162, "l"], stoma: [215, 170, "r"], lower_epidermis: [10, 160, "l"] },
  };
}

function chloroplast() {
  let s = ell(120, 70, 110, 58, KC("#d9efc6")) + ell(120, 70, 103, 51, KC("#e8f6dc"), 'stroke-width="1.2"');
  for (const [x0, x1] of [[56, 92], [118, 154], [178, 186]]) s += line(x0 + 26, 70, x1, 70, 1.4);
  s += line(42, 70, 56, 70, 1.4);
  for (const x of [56, 92, 154]) for (let i = 0; i < 5; i++) s += rect(x - 4, 52 + i * 7.5, 34, 6, 3, KC("#3f8f3a", "#9a9a9a"), 'stroke-width="1"');
  s += ell(118, 104, 16, 9, "#fff", 'stroke-width="1.2"');
  return { w: 240, h: 140, svg: s, parts: { double_membrane: [229, 70, "r"], granum: [52, 64, "l"], lamella: [140, 70, "r"], starch_grain: [102, 104, "l"], stroma: [176, 100, "r"] } };
}

function fern() {
  const g = KC("#5fa04e", "#fff"), brown = KC("#8a5a2b", "#bdbdbd");
  let s = groundHatch(0, 200, 176) + organ("M24 190 L184 190", 10, brown);
  for (const x of [40, 70, 110, 150, 172]) s += path(`M${x} 194 L${x - 6} 214 M${x} 194 L${x + 6} 212`, "none", 'stroke-width="1.2"');
  const frond = (p0, p1, p2, L, side) => {
    let f = path(`M${p0[0]} ${p0[1]} Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, "none", 'stroke-width="2"');
    for (let t = 0.22; t <= 0.96; t += 0.07) {
      const [x, y] = qpt(p0, p1, p2, t), [tx, ty] = qtan(p0, p1, p2, t), len = L * (1 - t * 0.7);
      for (const sg of [1, -1]) {
        const nx = -ty * sg, ny = tx * sg;
        f += rell(x + (nx * len) / 2, y + (ny * len) / 2, len / 2, 4.2, (Math.atan2(ny, nx) * 180) / Math.PI, g, 'stroke-width="1"');
      }
    }
    return f;
  };
  s += frond([70, 190], [52, 110], [104, 24], 34) + frond([120, 190], [136, 130], [178, 92], 24);
  s += path("M150 190 Q148 168 156 156 A9 9 0 1 0 146 150 A4 4 0 1 1 152 152", "none", 'stroke-width="2"');
  return { w: 204, h: 218, svg: s, parts: { frond: [104, 24, "r"], leaflet: [44, 116, "l"], young_leaf: [158, 150, "r"], underground_stem: [184, 190, "r"], roots: [34, 212, "l"] } };
}

function moss() {
  const g = KC("#5fa04e", "#fff"), brown = KC("#8a5a2b", "#000");
  let s = groundHatch(0, 160, 150);
  for (const [x, h] of [[30, 54], [58, 70], [86, 60], [116, 66], [140, 48]]) {
    s += line(x, 150, x, 150 - h, 1.6);
    for (let y = 148 - h; y < 146; y += 7) s += rell(x - 6, y + 3, 6, 2.4, 30, g, 'stroke-width="0.8"') + rell(x + 6, y + 3, 6, 2.4, -30, g, 'stroke-width="0.8"');
    for (const dx of [-5, 0, 5]) s += `<path d="M${x} 150 L${x + dx * 2} 166" stroke="${brown}" stroke-width="0.9" fill="none"/>`;
  }
  s += path("M86 92 Q84 50 92 22", "none", 'stroke-width="1.6"') + rell(96, 16, 7, 12, 20, KC("#b07a45", "#d6d6d6")) + path("M98 5 L106 2 L102 9", "none", 'stroke-width="1.2"');
  return { w: 160, h: 170, svg: s, parts: { capsule: [100, 14, "r"], stalk: [88, 56, "r"], leafy_stem: [146, 120, "r"], rhizoids: [28, 162, "l"] } };
}

// ---------------- batch G: small animals, frog, lizard and snake (Science and Technology 4 and 5) ----------------
function earthworm() {
  const c = KC("#d98b8b"), P = [[14, 46], [62, 6], [112, 44]], Q = [[112, 44], [162, 82], [222, 36]];
  let s = organ("M14 46 Q62 6 112 44 Q162 82 222 36", 18, c);
  for (const [p, a, b] of [[P, 0.08, 1], [Q, 0, 0.94]]) for (let t = a; t <= b; t += 0.07) {
    const [x, y] = qpt(p[0], p[1], p[2], t), [tx, ty] = qtan(p[0], p[1], p[2], t);
    s += line(x - ty * 7, y + tx * 7, x + ty * 7, y - tx * 7, 0.8);
  }
  s += organ("M170 61 Q180 60 190 55", 20, KC("#b85f5f", "#bdbdbd"));
  return { w: 236, h: 76, svg: s, parts: { head_end: [222, 36, "r"], saddle: [180, 50, "r"], segments: [70, 28, "l"] } };
}

function snail() {
  let s = path("M20 122 Q40 102 110 104 L168 100 Q186 98 188 112 Q186 124 160 124 L30 126 Q18 126 20 122 Z", KC("#c9b79c"));
  s += line(172, 102, 184, 66, 1.6) + line(178, 102, 198, 74, 1.6) + circ(184, 64, 3, "#000", 'stroke-width="0.6"') + circ(198, 72, 3, "#000", 'stroke-width="0.6"');
  s += circ(90, 74, 44, KC("#d9a066")) + path("M96 74 A6 6 0 0 1 84 74 A12 12 0 0 1 108 74 A18 18 0 0 1 72 74 A26 26 0 0 1 124 74 A34 34 0 0 1 56 74", "none", 'stroke-width="1.4"');
  return { w: 204, h: 132, svg: s, parts: { shell: [60, 40, "l"], tentacles: [198, 72, "r"], foot: [150, 122, "r"] } };
}

function spider() {
  const d = KC("#4a4a4a", "#fff");
  let s = "";
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) {
    const y = (v) => 76 + sg * (v - 76);
    s += `<polyline points="${118 + i * 6},${y(68)} ${100 + i * 20},${y(30)} ${80 + i * 34},${y(10)}" fill="none" stroke="#000" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  s += ell(66, 76, 36, 28, d) + ell(124, 76, 22, 18, d) + circ(140, 72, 2.4, "#fff", 'stroke-width="0.6"') + circ(140, 80, 2.4, "#fff", 'stroke-width="0.6"');
  return { w: 196, h: 152, svg: s, parts: { legs: [182, 10, "r"], abdomen: [30, 76, "l"], head_and_thorax: [146, 76, "r"] } };
}

function butterfly() {
  const w1 = KC("#f28c28"), w2 = KC("#f7c948");
  const up = "M96 70 Q40 4 16 36 Q8 78 96 86 Z", low = "M96 92 Q30 98 40 140 Q70 152 98 104 Z";
  let s = path(up, w1) + path(low, w2) + `<g transform="translate(200 0) scale(-1 1)">${path(up, w1) + path(low, w2)}</g>`;
  for (const [x, y] of [[44, 44], [156, 44], [60, 122], [140, 122]]) s += circ(x, y, 7, "#fff", 'stroke-width="1.2"');
  s += path("M98 48 Q92 26 82 14", "none", 'stroke-width="1.4"') + path("M102 48 Q108 26 118 14", "none", 'stroke-width="1.4"') + circ(82, 13, 3, "#000") + circ(118, 13, 3, "#000");
  s += ell(100, 90, 6, 40, KC("#3a3a3a", "#9a9a9a")) + circ(100, 48, 7, KC("#3a3a3a", "#9a9a9a"));
  return { w: 200, h: 152, svg: s, parts: { wings: [20, 40, "l"], antennae: [118, 13, "r"], body: [106, 118, "r"] } };
}

function frog() {
  const g = KC("#7bb35a");
  let s = path("M36 100 Q60 70 98 90 Q110 106 84 112 Z", g);
  s += path("M30 104 Q24 64 74 48 Q118 34 160 50 Q186 62 184 80 Q180 96 156 100 L44 108 Q32 110 30 104 Z", g);
  s += path("M84 112 L56 122 Q48 130 60 132 L118 130 L120 124 L68 122 L92 112 Z", g);
  s += path("M110 124 L140 118 L146 126 L138 126 L140 134 L130 130 L126 137 L114 132 Z", g);
  s += path("M138 98 L144 124 L156 124 L156 130 L136 130 L130 100 Z", g);
  s += circ(150, 44, 10, g) + circ(152, 43, 4.2, "#000") + circ(130, 64, 7, "none") + path("M184 78 Q168 86 146 80", "none", 'stroke-width="1.2"');
  return { w: 190, h: 142, svg: s, parts: { eye: [156, 36, "r"], eardrum: [137, 64, "r"], wet_skin: [90, 50, "l"], front_leg: [150, 128, "r"], back_leg: [60, 92, "l"], webbed_foot: [134, 134, "r"] } };
}

function lizard() {
  const g = KC("#9bb86a");
  let s = path("M72 50 Q34 48 6 72 Q34 60 72 64 Z", g);
  for (const [x, sx, sy] of [[88, -1, -1], [88, -1, 1], [134, 1, -1], [134, 1, 1]]) {
    const y0 = 56 + sy * 12;
    s += `<polyline points="${x},${y0} ${x + sx * 10},${y0 + sy * 18} ${x + sx * 2},${y0 + sy * 28}" fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round"/>`;
    for (const d of [-5, 0, 5]) s += line(x + sx * 2, y0 + sy * 28, x + sx * 2 + d, y0 + sy * 34, 1);
  }
  s += ell(110, 57, 44, 15, g) + ell(166, 57, 20, 12, g) + eye(172, 51, 2.2) + eye(172, 63, 2.2);
  for (let x = 80; x <= 140; x += 10) for (const y of [50, 58, 64]) s += `<path d="M${x} ${y} q3 -3 6 0" fill="none" stroke="#000" stroke-width="0.7"/>`;
  return { w: 194, h: 112, svg: s, parts: { head: [186, 57, "r"], scaly_skin: [110, 44, "r"], legs: [134, 98, "r"], claws: [86, 22, "l"], tail: [8, 72, "l"] } };
}

function snake() {
  const g = KC("#8fae5a");
  let s = organ("M14 92 Q50 46 90 80 Q130 114 162 72 Q178 50 200 50", 18, g);
  for (const [x, y] of [[36, 72], [60, 64], [84, 76], [108, 90], [132, 94], [152, 80], [176, 56]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#000"/>`;
  s += ell(210, 50, 15, 10, g) + eye(214, 46, 2.2) + path("M224 52 L236 52 M236 52 L242 48 M236 52 L242 56", "none", 'stroke-width="1.2"');
  return { w: 246, h: 104, svg: s, parts: { head: [212, 40, "r"], forked_tongue: [242, 52, "r"], scaly_skin: [108, 98, "r"], tail: [14, 92, "l"] } };
}

// ---------------- batch G: crop practices, seams and grafting (Agriculture 7 to 9) ----------------
function seedling(x, y, h, big = false) {
  const g = KC("#5fa04e", "#fff"), k = big ? 1.6 : 1;
  return line(x, y, x, y - h, big ? 2.4 : 1.6) + rell(x - 7 * k, y - h * 0.55, 8 * k, 3 * k, 30, g, 'stroke-width="1"') + rell(x + 7 * k, y - h * 0.75, 8 * k, 3 * k, -30, g, 'stroke-width="1"');
}
const caption = (x, y, t) => text(x, y, t, "middle", 'font-weight="bold" font-size="12"');

function thinning() {
  let s = caption(70, 12, "Before") + caption(210, 12, "After") + line(140, 6, 140, 108, 1);
  s += groundHatch(4, 136, 90) + groundHatch(144, 276, 90);
  for (const x of [26, 70, 114]) for (const dx of [-8, 0, 8]) s += seedling(x + dx, 90, 34 + (dx === 0 ? 10 : 0));
  for (const x of [166, 210, 254]) s += seedling(x, 90, 44, true);
  return { w: 280, h: 110, svg: s, parts: { crowded_seedlings: [70, 50, "r"], one_seedling_left: [254, 52, "r"] } };
}

function gapping() {
  let s = caption(70, 12, "Before") + caption(210, 12, "After") + line(140, 6, 140, 108, 1);
  s += groundHatch(4, 136, 90) + groundHatch(144, 276, 90);
  for (const x of [22, 118]) s += seedling(x, 90, 46, true);
  s += path("M60 90 Q70 98 80 90", "none", 'stroke-width="1.4"');
  for (const x of [162, 258]) s += seedling(x, 90, 46, true);
  s += seedling(210, 90, 24) + path("M200 92 Q210 99 220 92", "none", 'stroke-width="1.4"');
  return { w: 280, h: 110, svg: s, parts: { gap: [70, 94, "l"], new_seedling: [214, 70, "r"] } };
}

function earthingUp() {
  const soil = KC("#c9a56b", "#e4e4e4"), g = KC("#5fa04e", "#fff");
  let s = groundHatch(0, 200, 176) + path("M30 176 Q70 136 100 132 Q130 136 170 176 Z", soil);
  for (const [x, y] of [[66, 160], [90, 150], [120, 156], [140, 166], [100, 166]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#000"/>`;
  s += line(100, 132, 100, 20, 4);
  for (const [y, sg] of [[110, -1], [86, 1], [62, -1], [40, 1]]) s += path(`M100 ${y} Q${100 + sg * 40} ${y - 26} ${100 + sg * 70} ${y - 8} Q${100 + sg * 40} ${y - 12} 100 ${y + 6} Z`, g, 'stroke-width="1.2"');
  return { w: 200, h: 186, svg: s, parts: { stem: [100, 124, "r"], soil_heaped: [44, 166, "l"], ground_level: [4, 176, "l"] } };
}

const fabric = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const stitchLine = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="2" stroke-dasharray="4 3"/>`;
const FA = () => (K === COLOR ? "#2f6fb5" : "#000"), FB = () => (K === COLOR ? "#d64541" : "#8a8a8a");

function plainSeam() {
  let s = fabric("M10 40 L106 40 L106 56 L60 56", FA()) + fabric("M210 40 L114 40 L114 56 L160 56", FB()) + stitchLine(98, 44, 122, 44);
  s += text(60, 24, "Right side", "middle", 'font-size="11"') + text(110, 74, "Wrong side", "middle", 'font-size="11"');
  return { w: 220, h: 82, svg: s, parts: { fabric: [30, 40, "l"], stitching: [122, 44, "r"], seam_allowance: [60, 56, "l"], raw_edge: [160, 56, "r"] } };
}

function frenchSeam() {
  let s = fabric("M10 40 L100 40 L100 98 Q100 108 106 104 L106 64", FA()) + fabric("M210 40 L120 40 L120 98 Q120 108 114 104 L114 64", FB());
  s += stitchLine(94, 52, 126, 52) + stitchLine(104, 104, 116, 104);
  s += text(60, 24, "Right side", "middle", 'font-size="11"');
  return { w: 220, h: 116, svg: s, parts: { fabric: [30, 40, "l"], second_stitching: [126, 52, "r"], raw_edges_inside: [114, 66, "r"], first_stitching: [104, 104, "l"] } };
}

const stem = () => KC("#a87b4f", "#fff");
const bud = (x, y, sg) => path(`M${x} ${y} L${x + sg * 9} ${y - 6} L${x} ${y - 10} Z`, KC("#5fa04e", "#fff"), 'stroke-width="1"');
const roots = (x, y) => path(`M${x} ${y} L${x - 14} ${y + 16} M${x + 6} ${y} L${x + 4} ${y + 20} M${x + 12} ${y} L${x + 24} ${y + 14}`, "none", 'stroke-width="1.4"');
const tie = (x, y0, y1, w) => { let s = ""; for (let y = y0; y <= y1; y += 7) s += line(x - 3, y, x + w + 3, y + 5, 2.4); return s; };

function whipTongueGraft() {
  let s = caption(60, 12, "Cut") + caption(190, 12, "Joined and tied") + line(124, 6, 124, 250, 1);
  s += groundHatch(10, 110, 228) + groundHatch(140, 240, 228);
  s += path("M40 236 L40 130 L56 172 L48 160 L56 186 L56 236 Z", stem()) + roots(40, 236);
  s += path("M80 24 L96 24 L96 104 L80 64 L88 76 L80 50 Z", stem()) + bud(96, 40, 1) + bud(80, 60, -1) + bud(96, 80, 1);
  s += path("M182 236 L182 30 L198 30 L198 236 Z", stem()) + line(182, 120, 198, 160, 1.2) + bud(198, 44, 1) + bud(182, 66, -1) + bud(198, 88, 1) + tie(182, 112, 166, 16) + roots(182, 236);
  return { w: 250, h: 254, svg: s, parts: { scion: [96, 30, "r"], bud: [80, 60, "l"], tongue: [48, 164, "l"], stock: [40, 210, "l"], tying_material: [202, 140, "r"] } };
}

function cleftGraft() {
  let s = caption(60, 12, "Cut") + caption(190, 12, "Joined and tied") + line(124, 6, 124, 250, 1);
  s += groundHatch(10, 110, 228) + groundHatch(140, 240, 228);
  s += path("M30 236 L30 130 L50 130 L50 166 L54 130 L74 130 L74 236 Z", stem()) + roots(40, 236);
  s += path("M46 26 L58 26 L58 92 L52 112 L46 92 Z", stem()) + bud(58, 42, 1) + bud(46, 62, -1);
  s += path("M168 236 L168 130 L212 130 L212 236 Z", stem()) + roots(176, 236);
  s += path("M168 50 L180 50 L180 150 L174 166 L168 150 Z", stem()) + path("M200 50 L212 50 L212 150 L206 166 L200 150 Z", stem()) + bud(168, 70, -1) + bud(212, 70, 1);
  s += line(190, 130, 190, 170, 1.2) + tie(168, 134, 170, 44);
  return { w: 250, h: 254, svg: s, parts: { scion: [58, 34, "r"], wedge: [46, 98, "l"], cleft: [52, 156, "r"], stock: [30, 200, "l"], tying_material: [216, 150, "r"] } };
}

// ---------------- batch H: music (Creative Arts and Sports 7 to 9) ----------------
const head = (x, y, filled, big = false) => rell(x, y, big ? 9 : 7, big ? 6 : 5, -20, filled ? "#000" : "#fff", `stroke-width="${big ? 2.4 : 1.8}"`);
const stemUp = (x, y) => line(x + 6.4, y - 1.5, x + 6.4, y - 60, 1.8);
const noteDot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#000"/>`;
function note(kind) {
  return () => {
    const x = 26, y = 96;
    let s = "";
    if (kind === "semibreve") s = head(x + 6, y - 30, false, true);
    else if (kind === "pair") {
      s = head(18, y, true) + head(52, y, true) + stemUp(18, y) + stemUp(52, y) + `<rect x="23.4" y="${y - 62}" width="35" height="5.5" fill="#000"/>`;
    } else {
      s = head(x, y, !/minim/.test(kind)) + stemUp(x, y);
      if (kind === "quaver") s += path(`M${x + 6.4} ${y - 60} Q${x + 22} ${y - 44} ${x + 18} ${y - 24}`, "none", 'stroke-width="2.4"');
      if (/dotted/.test(kind)) s += noteDot(x + 13, y - 2);
    }
    return { w: 74, h: 108, svg: s, parts: {} };
  };
}
const miniStaff = () => { let s = ""; for (let i = 0; i < 5; i++) s += line(6, 30 + i * 10, 68, 30 + i * 10, 1.2); return s; };
function rest(kind) {
  return () => {
    let s = miniStaff();
    if (kind === "semibreve") s += `<rect x="29" y="40" width="16" height="6" fill="#000"/>`;
    if (kind === "minim") s += `<rect x="29" y="44" width="16" height="6" fill="#000"/>`;
    if (kind === "crotchet") s += path("M33 28 L42 39 L34 48 L42 58 Q30 54 37 66", "none", 'stroke-width="3.2"');
    if (kind === "quaver") s += `<circle cx="32" cy="43" r="3.4" fill="#000"/>` + path("M32 46 Q38 48 44 40 L35 66", "none", 'stroke-width="2"');
    return { w: 74, h: 92, svg: s, parts: {} };
  };
}
const STAFF_Y = [30, 42, 54, 66, 78];
function staff(clef) {
  return () => {
    let s = "";
    for (const y of STAFF_Y) s += line(10, y, 220, y, 1.3);
    s += line(10, 30, 10, 78, 1.3) + line(220, 30, 220, 78, 1.3);
    if (clef === "treble") s += path("M34 104 Q28 108 30 112 Q36 116 40 108 L34 18 Q34 6 42 10 Q48 18 36 36 Q16 58 20 74 Q26 90 42 86 Q52 80 48 68 Q42 60 34 66 Q30 72 36 76", "none", 'stroke-width="2.6"');
    else s += path("M24 44 Q24 28 40 29 Q56 32 54 50 Q50 72 24 88", "none", 'stroke-width="3.2"') + `<circle cx="26" cy="43" r="4.2" fill="#000"/>` + noteDot(62, 36) + noteDot(62, 48);
    const names = clef === "treble" ? ["e", "f", "g", "a", "b", "c", "d", "e2", "f2"] : ["g", "a", "b", "c", "d", "e", "f", "g2", "a2"];
    const parts = {};
    names.forEach((n, i) => (parts[n] = [214, 78 - i * 6, "r"]));
    return { w: 228, h: 118, svg: s, parts };
  };
}
const staffParts = (names, lineFirst) => Object.fromEntries(names.map((n, i) => [n.toLowerCase() + (i >= 7 ? "2" : ""), `${n} (${(i % 2 === 0) === lineFirst ? "line" : "space"})`]));

function pianoKeyboard() {
  let s = "";
  const W = 26, x0 = 10;
  for (let i = 0; i < 8; i++) s += rect(x0 + i * W, 10, W, 120, 1, "#fff", 'stroke-width="1.4"');
  for (const i of [0, 1, 3, 4, 5]) s += rect(x0 + (i + 1) * W - 8, 10, 16, 74, 1, "#000", 'stroke-width="1"');
  const at = (i) => x0 + i * W + W / 2;
  return {
    w: 230, h: 136, svg: s,
    parts: { middle_c: [at(0), 116, "l"], d: [at(1), 108, "l"], e: [at(2), 100, "l"], black_key: [x0 + W, 40, "l"], f: [at(3), 100, "r"], g: [at(4), 106, "r"], a: [at(5), 112, "r"], b: [at(6), 118, "r"] },
  };
}

// ---------------- batch H: Science and Technology 6 (fungi, invertebrates, circulation, light, levers, slopes) ----------------
const arrowTo = (x, y, dx, dy, s = 9) => {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  return `<path d="M${r1(x)} ${r1(y)} L${r1(x - ux * s - uy * s * 0.5)} ${r1(y - uy * s + ux * s * 0.5)} L${r1(x - ux * s + uy * s * 0.5)} ${r1(y - uy * s - ux * s * 0.5)} Z" fill="#000"/>`;
};

function heartSection() {
  const blue = KC("#8fb4e8", "#fff"), red = KC("#e88f8f", "#d6d6d6"), wall = KC("#f2c4c4", "#f0f0f0");
  let s = organ("M60 64 L60 10", 18, blue) + organ("M104 66 L104 28 Q104 12 86 12", 16, blue) + organ("M150 66 L150 30 Q150 8 172 8 Q192 8 194 30", 18, red) + organ("M200 86 L230 86", 12, red);
  s += path("M34 80 Q34 52 70 54 L200 54 Q212 56 208 90 Q212 170 170 214 Q140 244 120 252 Q70 224 46 170 Q30 130 34 80 Z", wall);
  s += path("M44 82 Q44 64 70 64 L108 64 L108 116 L48 116 Q44 104 44 82 Z", blue) + path("M132 64 L196 64 Q200 76 198 116 L132 116 Z", red);
  s += path("M52 126 L108 126 L112 226 Q76 196 58 162 Q50 144 52 126 Z", blue) + path("M142 128 L186 128 Q192 160 174 192 Q156 214 132 226 L134 128 Z", red);
  s += path("M62 114 L74 128 M98 114 L86 128 M150 114 L160 128 M184 114 L172 128", "none", 'stroke-width="2"');
  return {
    w: 238, h: 256, svg: s,
    parts: { vena_cava: [52, 16, "l"], pulmonary_artery: [90, 12, "l"], aorta: [194, 28, "r"], pulmonary_vein: [230, 86, "r"], right_atrium: [70, 90, "l"], valve: [68, 121, "l"], right_ventricle: [80, 170, "l"], left_atrium: [176, 96, "r"], septum: [121, 160, "r"], left_ventricle: [164, 176, "r"] },
  };
}

function bloodVessels() {
  const wall = KC("#f2c4c4", "#e4e4e4"), blood = KC("#d7263d", "#9a9a9a");
  let s = circ(52, 56, 40, wall) + circ(52, 56, 13, blood);
  s += ell(160, 56, 42, 30, wall) + ell(160, 56, 35, 23, KC("#7a3b8f", "#bdbdbd"));
  s += circ(256, 56, 11, wall) + circ(256, 56, 6, blood, 'stroke-width="1"');
  return { w: 280, h: 112, svg: s, parts: { artery: [14, 56, "l"], thick_wall: [52, 20, "l"], vein: [202, 56, "r"], capillary: [267, 56, "r"] } };
}

function mushroom() {
  const cap = KC("#c98a55"), stalk = KC("#f3e6c8", "#fff");
  let s = groundHatch(0, 160, 178);
  for (const dx of [-30, -14, 4, 22, 36]) s += path(`M${80 + dx / 3} 178 Q${80 + dx} 190 ${80 + dx * 1.4} 198`, "none", 'stroke-width="1"');
  s += path("M66 84 L62 178 L98 178 L94 84 Z", stalk) + ell(80, 112, 20, 6, stalk);
  s += path("M10 72 Q80 -8 150 72 Q80 92 10 72 Z", cap);
  for (const x of [24, 40, 56, 72, 88, 104, 120, 136]) s += line(x, 72 + (x < 80 ? (x - 10) / 10 : (150 - x) / 10), 80, 84, 0.8);
  return { w: 160, h: 202, svg: s, parts: { cap: [30, 40, "l"], gills: [132, 76, "r"], ring: [100, 112, "r"], stalk: [64, 150, "l"], hyphae: [108, 196, "r"] } };
}

function breadMould() {
  let s = rect(10, 150, 220, 26, 4, KC("#e6b979"));
  s += path("M14 148 Q60 136 100 148 Q150 160 226 144", "none", 'stroke-width="1.4"');
  for (const [x, h] of [[44, 90], [108, 110], [170, 80]]) {
    s += line(x, 146, x, 146 - h, 1.6) + circ(x, 140 - h, 13, KC("#3a3a3a", "#fff"));
    for (const [dx, dy] of [[-5, -4], [4, -6], [0, 3], [6, 4], [-6, 5]]) s += `<circle cx="${x + dx}" cy="${140 - h + dy}" r="1.6" fill="${K === COLOR ? "#fff" : "#000"}"/>`;
    for (const dx of [-6, 0, 6]) s += line(x, 150, x + dx, 162, 1);
  }
  return { w: 240, h: 180, svg: s, parts: { sporangium: [121, 30, "r"], stalk: [110, 90, "r"], hyphae: [60, 142, "l"], rhizoids: [38, 160, "l"], bread: [226, 170, "r"] } };
}

function millipede() {
  const c = KC("#7a4b2a", "#d6d6d6");
  let s = "";
  for (let x = 30; x <= 210; x += 12) {
    const y = 36 + Math.sin(x / 30) * 4;
    s += line(x - 3, y + 6, x - 5, y + 20, 1.2) + line(x + 3, y + 6, x + 1, y + 20, 1.2) + ell(x, y, 8, 9, c, 'stroke-width="1.2"');
  }
  const hy = 36 + Math.sin(222 / 30) * 4;
  s += circ(224, hy, 9, c) + path(`M228 ${r1(hy - 6)} Q236 ${r1(hy - 18)} 244 ${r1(hy - 16)} M230 ${r1(hy - 4)} Q240 ${r1(hy - 8)} 248 ${r1(hy - 4)}`, "none", 'stroke-width="1.2"');
  return { w: 252, h: 64, svg: s, parts: { head: [230, 28, "r"], segments: [100, 26, "l"], legs: [60, 58, "l"] } };
}

function centipede() {
  const c = KC("#c0634f", "#d6d6d6");
  let s = "";
  for (let x = 30; x <= 206; x += 16) s += line(x, 46, x - 10, 18, 1.4) + line(x, 54, x - 10, 82, 1.4);
  for (let x = 30; x <= 206; x += 16) s += rect(x - 7, 42, 14, 16, 3, c, 'stroke-width="1.2"');
  s += ell(222, 50, 11, 9, c) + path("M230 44 Q244 30 252 32 M230 56 Q244 70 252 68", "none", 'stroke-width="1.2"') + path("M232 46 L240 50 L232 54", "none", 'stroke-width="2"');
  return { w: 256, h: 96, svg: s, parts: { head: [222, 40, "r"], poison_claws: [240, 50, "r"], body_segments: [100, 44, "l"], one_pair_of_legs: [20, 82, "l"] } };
}

function tick() {
  const c = KC("#8a5a3b", "#d6d6d6");
  let s = "";
  for (const sg of [1, -1]) for (let i = 0; i < 4; i++) {
    const y = 48 + i * 18, x = 100 + sg * 30;
    s += `<polyline points="${x},${y} ${x + sg * 26},${y - 10 + i * 4} ${x + sg * 40},${y + 6 + i * 6}" fill="none" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`;
  }
  s += ell(100, 82, 36, 46, c) + ell(100, 26, 11, 12, c) + path("M95 15 L93 6 M105 15 L107 6", "none", 'stroke-width="1.6"');
  return { w: 200, h: 134, svg: s, parts: { mouthparts: [107, 6, "r"], body: [128, 100, "r"], eight_legs: [44, 70, "l"] } };
}

function leverClass(kind) {
  return () => {
    let s = rect(20, 60, 300, 10, 2, K.wood);
    const piv = kind === "second" || kind === "third" ? 30 : 170;
    s = path(`M${piv} 70 L${piv - 20} 110 L${piv + 20} 110 Z`, K.metalDark) + s;
    const loadX = kind === "second" ? 150 : 272, effX = kind === "second" ? 300 : 150;
    s += rect(loadX - 22, 28, 44, 32, 2, K.metalDark);
    s += line(effX, 58, effX, 20, 2.2) + arrowTo(effX, 10, 0, -1, 12);
    return { w: 340, h: 116, svg: s, parts: { load: [loadX + 22, 40, "r"], effort: [effX, 14, "l"], fulcrum: [piv - 20, 106, "l"], lever: [240, 70, "r"] } };
  };
}

function planeMirror() {
  let s = line(30, 140, 230, 140, 3);
  for (let x = 34; x < 230; x += 10) s += line(x, 142, x - 8, 152, 1);
  s += `<line x1="130" y1="140" x2="130" y2="20" stroke="#000" stroke-width="1.2" stroke-dasharray="5 4"/>`;
  s += line(40, 30, 130, 140, 1.8) + line(130, 140, 220, 30, 1.8) + arrowTo(88, 88.7, 90, 110) + arrowTo(178, 88.7, 90, -110);
  s += path("M117 124 A20 20 0 0 1 130 120", "none", 'stroke-width="1"') + path("M130 120 A20 20 0 0 1 143 124", "none", 'stroke-width="1"');
  s += text(119, 112, "i", "middle", 'font-style="italic"') + text(141, 112, "r", "middle", 'font-style="italic"');
  return { w: 260, h: 158, svg: s, parts: { incident_ray: [64, 59, "l"], reflected_ray: [196, 59, "r"], normal: [130, 24, "r"], mirror: [228, 140, "r"], angle_of_incidence: [119, 112, "l"], angle_of_reflection: [141, 112, "r"] } };
}

function lightStraight() {
  let s = rect(20, 86, 14, 44, 1, KC("#f7e9c4", "#fff")) + ell(27, 76, 5, 9, KC("#ffc93c", "#e4e4e4"), 'stroke-width="1.2"');
  for (const x of [90, 150, 210]) s += rect(x, 36, 7, 38, 0, KC("#d9c3a0", "#fff"), 'stroke-width="1.2"') + rect(x, 82, 7, 48, 0, KC("#d9c3a0", "#fff"), 'stroke-width="1.2"');
  s += `<line x1="34" y1="78" x2="252" y2="78" stroke="#000" stroke-width="1" stroke-dasharray="5 4"/>`;
  s += path("M256 78 Q272 66 288 78 Q272 90 256 78 Z", "#fff") + circ(272, 78, 4, "#000");
  return { w: 296, h: 136, svg: s, parts: { candle: [20, 110, "l"], card: [214, 110, "r"], hole: [93, 78, "l"], eye: [288, 78, "r"] } };
}

function inclinedPlane() {
  let s = path("M20 120 L240 120 L240 40 Z", K.wood);
  s += `<g transform="translate(140 76.4) rotate(-20)">${rect(-18, -24, 36, 24, 2, K.metalDark)}</g>`;
  s += line(164, 58, 206, 43, 1.8) + arrowTo(214, 40, 42, -15, 11);
  s += line(250, 40, 250, 120, 1) + arrowTo(250, 40, 0, -1, 7) + arrowTo(250, 120, 0, 1, 7);
  return { w: 266, h: 126, svg: s, parts: { load: [130, 64, "l"], effort: [214, 40, "r"], slope: [80, 98, "l"], height: [250, 84, "r"] } };
}

// ---------------- batch H: Social Studies (the earth, faulting, early tools) ----------------
function solarSystem() {
  // A quarter of the Sun in the corner; the planets on their orbits along one slanting line, so no label crosses a planet.
  const P = [["mercury", 72, 3, "#9a8f86"], ["venus", 94, 5, "#e3c27a"], ["earth", 118, 5.5, "#3f7be0"], ["mars", 142, 4.5, "#d0623a"], ["jupiter", 184, 15, "#d8a874"], ["saturn", 232, 12, "#e3c98f"], ["uranus", 272, 9, "#8fd3e3"], ["neptune", 306, 9, "#3f5fd8"]];
  const c = Math.cos((35 * Math.PI) / 180), sn = Math.sin((35 * Math.PI) / 180);
  let s = `<path d="M0 0 L52 0 A52 52 0 0 1 0 52 Z" fill="${KC("#ffc93c", "#fff")}" ${attrs()}/>`;
  for (const [, r] of P) s += `<path d="M${r} 0 A${r} ${r} 0 0 1 0 ${r}" fill="none" stroke="#000" stroke-width="0.7" stroke-dasharray="3 3"/>`;
  const parts = { sun: [22, 14, "r"] };
  for (const [id, r, size, col] of P) {
    const x = r * c, y = r * sn;
    if (id === "saturn") s += ell(x, y, size + 9, 3.5, "none", 'stroke-width="1.4"');
    s += circ(x, y, size, KC(col, "#fff"));
    parts[id] = [x + size, y, "r"];
  }
  return { w: 270, h: 200, svg: s, parts };
}

function earthLayers() {
  let s = circ(110, 110, 100, KC("#8a5a2b", "#bdbdbd")) + circ(110, 110, 92, KC("#f28c28", "#fff")) + circ(110, 110, 54, KC("#f7c948", "#e4e4e4")) + circ(110, 110, 26, KC("#e04a2b", "#9a9a9a"));
  return { w: 220, h: 220, svg: s, parts: { inner_core: [118, 116, "r"], outer_core: [143, 133, "r"], mantle: [171, 152, "r"], crust: [189, 165, "r"] } };
}

const strata = (pts, ys, x0, x1) => ys.map((y) => line(x0(y), y, x1(y), y, 1)).join("");
function normalFault() {
  const rock = KC("#e6cfa3", "#fff");
  const px = (y) => 150 - ((y - 40) * 40) / 110;
  let s = path("M10 40 L150 40 L110 150 L10 150 Z", rock) + path(`M${r1(px(64))} 64 L270 64 L270 150 L110 150 Z`, rock);
  s += strata(null, [70, 100, 130], () => 10, px) + strata(null, [94, 124], px, () => 270);
  s += line(70, 22, 30, 22, 1.8) + arrowTo(26, 22, -1, 0) + line(210, 46, 250, 46, 1.8) + arrowTo(254, 46, 1, 0);
  return { w: 280, h: 156, svg: s, parts: { fault_line: [px(118), 118, "l"], fault_scarp: [146, 52, "r"], upthrown_block: [40, 56, "l"], downthrown_block: [240, 100, "r"], rock_layers: [30, 100, "l"] } };
}

function riftValley() {
  const rock = KC("#e6cfa3", "#fff");
  const lx = (y) => 110 + ((y - 40) * 30) / 110, rx = (y) => 210 - ((y - 40) * 30) / 110;
  let s = path("M10 40 L110 40 L140 150 L10 150 Z", rock) + path(`M${r1(lx(90))} 90 L${r1(rx(90))} 90 L180 150 L140 150 Z`, rock) + path("M210 40 L310 40 L310 150 L180 150 Z", rock);
  s += strata(null, [70, 110], () => 10, lx) + strata(null, [120], lx, rx) + strata(null, [70, 110], rx, () => 310);
  s += line(70, 22, 30, 22, 1.8) + arrowTo(26, 22, -1, 0) + line(250, 22, 290, 22, 1.8) + arrowTo(294, 22, 1, 0);
  return { w: 320, h: 156, svg: s, parts: { escarpment: [lx(64), 64, "l"], valley_floor: [160, 90, "r"], sunken_block: [160, 128, "r"], fault_line: [rx(124), 124, "r"] } };
}

function handAxe() {
  let s = path("M60 10 Q102 60 96 120 Q82 162 60 164 Q38 162 24 120 Q18 60 60 10 Z", KC("#a8a29a", "#e4e4e4"));
  for (const d of ["M60 14 Q56 60 62 120", "M40 40 Q52 60 46 90", "M80 40 Q70 64 76 92", "M32 110 Q48 120 60 140", "M88 110 Q74 122 66 142"]) s += path(d, "none", 'stroke-width="1"');
  return { w: 120, h: 170, svg: s, parts: { pointed_end: [60, 12, "r"], cutting_edge: [98, 90, "r"], rounded_base: [40, 154, "l"] } };
}

// ---------------- batch H: knitting and crop pests (Agriculture 7 and 8) ----------------
const yarn = () => KC("#d64541", "#fff");
function knitStitch() {
  let s = "";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const x = 20 + c * 26, y = 18 + r * 22;
    s += rell(x + 6, y + 10, 8, 4, 60, yarn(), 'stroke-width="1.2"') + rell(x + 18, y + 10, 8, 4, -60, yarn(), 'stroke-width="1.2"');
  }
  return { w: 196, h: 132, svg: s, parts: {} };
}
function purlStitch() {
  let s = "";
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
    const x = 14 + c * 24 + (r % 2) * 12, y = 20 + r * 18;
    s += ell(x + 10, y, 11, 5, yarn(), 'stroke-width="1.2"');
  }
  return { w: 208, h: 128, svg: s, parts: {} };
}

function aphid() {
  const g = KC("#8fc46a");
  let s = "";
  for (const [x, sg] of [[44, 1], [60, 1], [76, 1]]) s += `<polyline points="${x},62 ${x - 6},84 ${x - 14},92" fill="none" stroke="#000" stroke-width="1.4"/>` + `<polyline points="${x},38 ${x - 6},18 ${x - 14},10" fill="none" stroke="#000" stroke-width="1.4"/>`;
  s += path("M100 50 Q100 26 70 26 Q30 26 24 50 Q30 74 70 74 Q100 74 100 50 Z", g) + circ(108, 50, 9, g) + eye(112, 46, 1.8);
  s += path("M114 44 Q130 26 150 24 M114 56 Q130 70 150 74", "none", 'stroke-width="1.2"') + path("M40 32 L30 20 M40 68 L30 80", "none", 'stroke-width="2.4"');
  return { w: 156, h: 98, svg: s, parts: { antennae: [150, 24, "r"], legs: [30, 92, "l"], body: [70, 74, "r"] } };
}
function caterpillar() {
  const g = KC("#7bb35a");
  let s = "";
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 20, y = 56 - Math.sin(i / 2.2) * 10;
    if (i < 3 || i > 5) s += line(x, y + 12, x, y + 20, 2.4);
    s += circ(x, y, 12, g, 'stroke-width="1.4"');
  }
  s += circ(210, 50, 12, g) + eye(214, 46, 2) + path("M212 38 L216 28 M220 40 L228 32", "none", 'stroke-width="1.2"');
  return { w: 232, h: 84, svg: s, parts: { head: [222, 50, "r"], body_segments: [90, 34, "r"], legs: [30, 76, "l"] } };
}
function cutworm() {
  let s = organ("M60 30 Q20 30 22 64 Q26 96 62 96 Q96 94 96 66", 22, KC("#8a7a6a", "#d6d6d6"));
  s += circ(96, 60, 12, KC("#5a4a3a", "#9a9a9a"));
  for (const t of [40, 55, 70, 85]) s += line(t - 20, 50 + (t % 30), t - 8, 54 + (t % 30), 0.6);
  return { w: 120, h: 112, svg: s, parts: { head: [106, 56, "r"], curled_body: [16, 64, "l"] } };
}

// ---------------- batch I: Science and Technology (states, air, waste, energy) ----------------
function changeOfState() {
  let s = "";
  const box = (state, x, y, name) => { const b = particles(state)(); s += `<g transform="translate(${x} ${y})">${b.svg}</g>` + caption(x + 50, y + 112, name); };
  box("gas", 160, 4, "Gas");
  box("solid", 20, 214, "Solid");
  box("liquid", 300, 214, "Liquid");
  const arr = (x1, y1, x2, y2) => line(x1, y1, x2 - (x2 - x1) * 0.04, y2 - (y2 - y1) * 0.04, 1.8) + arrowTo(x2, y2, x2 - x1, y2 - y1, 10);
  const arc = (x1, cy, x2, d) => path(`M${x1} 334 Q${cy} ${d} ${x2 - (x2 > x1 ? 4 : -4)} 336`, "none", 'stroke-width="1.8"') + arrowTo(x2, 334, x2 > x1 ? 1 : -1, -0.5, 10);
  s += arc(70, 210, 350, 398) + arc(330, 210, 90, 372);
  s += arr(60, 210, 150, 100) + arr(166, 110, 80, 214);
  s += arr(360, 210, 270, 100) + arr(254, 110, 340, 214);
  return {
    w: 420, h: 372, svg: s,
    parts: { melting: [314, 352, "r"], freezing: [120, 346, "l"], sublimation: [96, 156, "l"], deposition: [128, 158, "l"], evaporation: [324, 156, "r"], condensation: [292, 158, "r"] },
  };
}

function candleJar() {
  const water = KC("#bfe0f7", "#e4e4e4");
  let s = path("M20 150 L20 230 L300 230 L300 150", "#fff", 'stroke-width="2.2"');
  s += shade("M22 176 L298 176 L298 228 L22 228 Z", water) + line(22, 176, 100, 176, 1.2) + line(220, 176, 298, 176, 1.2);
  s += shade("M104 152 L216 152 L216 228 L104 228 Z", water);
  s += rect(150, 120, 20, 108, 1, KC("#f7e9c4", "#fff"), 'stroke-width="1.4"') + line(160, 120, 160, 112, 1.4);
  s += path("M160 84 Q172 100 160 112 Q148 100 160 84 Z", K.luminous, 'stroke-width="1.2"');
  s += path("M100 228 L100 40 Q100 24 116 24 L204 24 Q220 24 220 40 L220 228", "none", 'stroke-width="2.4"');
  s += line(104, 152, 216, 152, 1.2);
  s += `<line x1="226" y1="176" x2="226" y2="152" stroke="#000" stroke-width="1"/>` + arrowTo(226, 152, 0, -1, 7);
  return { w: 320, h: 240, svg: s, parts: { gas_jar: [100, 60, "l"], candle: [150, 200, "l"], flame: [168, 96, "r"], water_rises: [226, 160, "r"], trough: [298, 210, "r"], water: [40, 200, "l"] } };
}

function bananaPeel() {
  const y = KC("#f6d743", "#fff"), b = KC("#7a5b2e", "#000");
  let s = path("M60 40 Q70 30 80 40 L78 70 Q70 74 62 70 Z", y);
  s += path("M62 70 Q30 80 12 120 Q34 108 64 86 Z", y) + path("M78 70 Q110 80 128 120 Q106 108 76 86 Z", y);
  s += path("M64 72 Q60 110 48 140 Q72 128 74 90 Z", y);
  s += `<circle cx="22" cy="114" r="3" fill="${b}"/><circle cx="114" cy="112" r="3" fill="${b}"/><circle cx="56" cy="126" r="3" fill="${b}"/>`;
  s += rect(66, 28, 8, 12, 2, KC("#6b8e23", "#fff"), 'stroke-width="1.2"');
  return { w: 140, h: 150, svg: s, parts: {} };
}
function plasticBottle() {
  const c = KC("#d6eefc", "#fff");
  let s = rect(48, 8, 24, 14, 2, KC("#2f6fb5", "#d6d6d6"));
  s += path("M50 22 L70 22 L72 38 Q94 50 94 74 L94 176 Q94 186 84 186 L36 186 Q26 186 26 176 L26 74 Q26 50 48 38 Z", c);
  s += rect(26, 96, 68, 34, 0, KC("#e8f6e8", "#e4e4e4"), 'stroke-width="1.2"') + line(30, 150, 90, 150, 1) + line(30, 160, 90, 160, 1);
  return { w: 120, h: 194, svg: s, parts: {} };
}
function tinCan() {
  let s = path("M24 30 L24 150 Q60 164 96 150 L96 30", K.metal) + ell(60, 30, 36, 10, KC("#eef1f5", "#fff"));
  s += ell(60, 30, 30, 7, "none", 'stroke-width="1"');
  s += path("M24 62 Q60 76 96 62 L96 118 Q60 132 24 118 Z", KC("#d7263d", "#d6d6d6"), 'stroke-width="1.2"');
  s += path("M24 140 Q60 154 96 140", "none", 'stroke-width="1"');
  return { w: 120, h: 166, svg: s, parts: {} };
}
function polytheneBag() {
  const c = KC("#eef6ff", "#fff");
  let s = path("M30 60 L30 34 Q30 14 44 14 Q56 14 56 34 L56 60 M94 60 L94 34 Q94 14 108 14 Q122 14 122 34 L122 60", "none", 'stroke-width="2"');
  s += path("M20 60 L132 60 L140 172 Q126 182 110 172 Q94 184 76 172 Q58 184 42 172 Q26 182 12 172 Z", c);
  s += path("M44 90 Q60 110 50 140 M100 86 Q92 116 108 144", "none", 'stroke-width="1"');
  return { w: 152, h: 186, svg: s, parts: {} };
}
function dryLeaves() {
  const leaf = (cx, cy, deg, c) => rell(cx, cy, 36, 14, deg, c, 'stroke-width="1.4"') + `<line x1="${r1(cx - 32 * Math.cos(deg * Math.PI / 180))}" y1="${r1(cy - 32 * Math.sin(deg * Math.PI / 180))}" x2="${r1(cx + 32 * Math.cos(deg * Math.PI / 180))}" y2="${r1(cy + 32 * Math.sin(deg * Math.PI / 180))}" stroke="#000" stroke-width="1"/>`;
  let s = leaf(60, 60, -20, KC("#c58b3c", "#fff")) + leaf(90, 96, 30, KC("#a8652a", "#e4e4e4")) + leaf(48, 112, 70, KC("#d9a65a", "#fff"));
  return { w: 140, h: 150, svg: s, parts: {} };
}

function solarPanel() {
  const cell = KC("#244a86", "#d6d6d6");
  let s = path("M30 40 L230 40 L210 140 L10 140 Z", cell, 'stroke-width="2"');
  for (let i = 1; i < 5; i++) { const t = i / 5; s += line(30 + 200 * t, 40, 10 + 200 * t, 140, 1); }
  for (let j = 1; j < 3; j++) { const t = j / 3; s += line(30 - 20 * t, 40 + 100 * t, 230 - 20 * t, 40 + 100 * t, 1); }
  s += line(120, 140, 120, 200, 3) + line(80, 200, 160, 200, 3);
  s += path("M200 150 Q230 170 250 170", "none", 'stroke-width="2"') + rect(250, 158, 30, 24, 2, K.metal) + text(265, 171, "+ -", "middle", 'font-size="10"');
  s += circ(254, 20, 12, K.luminous);
  for (let a = 0; a < 360; a += 45) { const r = (a * Math.PI) / 180; s += line(254 + 16 * Math.cos(r), 20 + 16 * Math.sin(r), 254 + 22 * Math.cos(r), 20 + 22 * Math.sin(r), 1.4); }
  return { w: 284, h: 208, svg: s, parts: { sun: [242, 20, "l"], solar_cells: [120, 90, "l"], stand: [120, 176, "l"], battery: [280, 170, "r"] } };
}
function windTurbine() {
  let s = path("M94 300 L100 90 L108 90 L114 300 Z", "#fff");
  s += rect(90, 78, 34, 18, 5, K.metal);
  const blade = (deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), d = Math.sin(a); const x = 92, y = 86; return path(`M${r1(x)} ${r1(y)} L${r1(x + 80 * c - 6 * d)} ${r1(y + 80 * d + 6 * c)} L${r1(x + 86 * c)} ${r1(y + 86 * d)} L${r1(x + 10 * d)} ${r1(y - 10 * c)} Z`, "#fff"); };
  s += blade(-90) + blade(30) + blade(150) + circ(92, 86, 7, K.metalDark);
  s += groundHatch(40, 170, 300);
  return { w: 190, h: 310, svg: s, parts: { blades: [150, 120, "r"], hub: [92, 86, "l"], generator_housing: [124, 84, "r"], tower: [104, 220, "r"] } };
}
function hydroDam() {
  const water = KC("#8fc3ea", "#e4e4e4");
  let s = shade("M10 60 L150 60 L150 200 L10 200 Z", water) + line(10, 60, 150, 60, 1.2);
  s += path("M150 40 L190 40 L230 200 L150 200 Z", KC("#c7c7c7", "#fff"), 'stroke-width="2"');
  s += path("M160 170 L250 170 L250 182 L160 182", "none", 'stroke-width="2"') + rect(250, 152, 40, 40, 3, K.metal) + circ(270, 172, 10, "#fff");
  s += shade("M290 186 L360 186 L360 200 L290 200 Z", water) + line(290, 186, 360, 186, 1.2);
  s += path("M300 152 L300 110 L340 80 L360 80", "none", 'stroke-width="1.6"') + line(350, 70, 350, 90, 1.6) + line(360, 70, 360, 90, 1.6);
  s += line(10, 200, 360, 200, 2);
  return { w: 370, h: 210, svg: s, parts: { reservoir: [40, 120, "l"], dam_wall: [190, 100, "r"], pipe: [205, 176, "l"], turbine: [270, 172, "r"], power_lines: [350, 74, "r"], river: [340, 193, "r"] } };
}

// ---------------- batch I: Pre-Technical (ladder, timber) ----------------
function ladder() {
  let s = rect(200, 10, 40, 270, 0, KC("#e5e1da", "#fff")) + line(200, 10, 200, 280, 2);
  s += groundHatch(10, 250, 280);
  const top = [198, 30], foot = [140, 278];
  const off = 22;
  s += line(top[0] - off, top[1], foot[0] - off, foot[1], 4) + line(top[0], top[1], foot[0], foot[1], 4);
  for (let i = 1; i < 10; i++) { const t = i / 10; s += line(top[0] - off + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t, top[0] + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t, 2.4); }
  s += rect(foot[0] - off - 6, 276, 12, 6, 2, KC("#333", "#000")) + rect(foot[0] - 6, 276, 12, 6, 2, KC("#333", "#000"));
  s += `<line x1="140" y1="294" x2="200" y2="294" stroke="#000" stroke-width="1"/>` + arrowTo(140, 294, -1, 0, 6) + arrowTo(200, 294, 1, 0, 6) + text(170, 304, "1 part", "middle", 'font-size="10"');
  s += `<line x1="250" y1="30" x2="250" y2="280" stroke="#000" stroke-width="1"/>` + arrowTo(250, 30, 0, -1, 6) + arrowTo(250, 280, 0, 1, 6) + text(256, 160, "4 parts", "start", 'font-size="10"');
  return { w: 300, h: 310, svg: s, parts: { stile: [125, 140, "l"], rung: [160, 160, "l"], non_slip_feet: [124, 280, "l"], wall: [220, 60, "r"] } };
}
function logSection() {
  const bark = KC("#6b4a2b", "#9a9a9a"), sap = KC("#f2d6a2", "#fff"), heart = KC("#c98a4b", "#d6d6d6");
  let s = circ(120, 120, 108, bark) + circ(120, 120, 94, sap) + circ(120, 120, 58, heart, 'stroke-width="1.2"');
  for (const r of [20, 36, 48, 70, 82]) s += circ(120, 120, r, "none", 'stroke-width="0.9"');
  for (let a = 0; a < 360; a += 40) { const t = (a * Math.PI) / 180; s += line(120 + 8 * Math.cos(t), 120 + 8 * Math.sin(t), 120 + 90 * Math.cos(t), 120 + 90 * Math.sin(t), 0.8); }
  s += circ(120, 120, 5, "#000");
  return { w: 240, h: 240, svg: s, parts: { bark: [224, 120, "r"], sapwood: [206, 150, "r"], heartwood: [96, 76, "l"], annual_rings: [52, 130, "l"], pith: [120, 120, "l"], medullary_rays: [188, 70, "r"] } };
}

// ---------------- batch I: Social Studies (contours) ----------------
function contourHill() {
  let s = "";
  const rings = [[80, 52], [64, 40], [46, 28], [26, 16]];
  rings.forEach(([rx, ry], i) => (s += ell(140 + i * 4, 80, rx, ry, "none", 'stroke-width="1.4"')));
  ["100", "200", "300", "400"].forEach((v, i) => (s += text(140 + i * 4, 80 - rings[i][1] + 1, v, "middle", 'font-size="9" style="paint-order:stroke" stroke="#fff" stroke-width="3"')));
  s += `<path d="M148 76 L152 84 L144 84 Z" fill="#000"/>` + line(44, 80, 236, 80, 1) + text(36, 80, "X", "end", 'font-weight="bold"') + text(244, 80, "Y", "start", 'font-weight="bold"');
  s += line(40, 260, 240, 260, 1.4);
  for (const [v, y] of [[100, 240], [200, 216], [300, 192], [400, 168]]) s += `<line x1="40" y1="${y}" x2="240" y2="${y}" stroke="#000" stroke-width="0.6" stroke-dasharray="3 3"/>` + text(34, y, String(v), "end", 'font-size="9"');
  s += path("M52 260 Q56 248 60 240 L80 216 L102 192 L126 168 Q148 140 166 160 L178 168 L194 192 L208 216 L220 240 Q224 250 228 260 Z", KC("#c9a56b", "#e4e4e4"), 'stroke-width="1.6"');
  for (const x of [60, 80, 102, 126, 178, 194, 208, 220]) s += `<line x1="${x}" y1="80" x2="${x}" y2="258" stroke="#000" stroke-width="0.4" stroke-dasharray="2 4"/>`;
  s += text(140, 278, "Cross-section from X to Y", "middle", 'font-size="10"');
  return { w: 260, h: 288, svg: s, parts: { contour_line: [64, 80, "l"], summit: [148, 76, "r"], contour_value: [222, 78, "r"], gentle_slope: [90, 204, "l"], steep_slope: [201, 204, "r"] } };
}

// ---------------- batch I: Creative Arts and Sports ----------------
function javelin() {
  let s = line(10, 70, 330, 16, 3) + path("M330 16 L346 12 L332 20 Z", "#000");
  s += path("M10 70 L4 72 L10 67", "none", 'stroke-width="2"');
  s += rect(150, 36, 46, 9, 2, KC("#c8553d", "#d6d6d6"), 'transform="rotate(-9.6 173 40)"');
  return { w: 352, h: 84, svg: s, parts: { tip: [344, 12, "r"], grip: [172, 40, "r"], shaft: [80, 58, "l"], tail: [8, 70, "l"] } };
}
function rugbyBall() {
  let s = rell(110, 70, 96, 54, -15, KC("#c08a5a", "#fff"), 'stroke-width="2"');
  s += path("M30 88 Q110 92 190 52", "none", 'stroke-width="1.2"') + path("M40 54 Q110 40 182 86", "none", 'stroke-width="1"');
  s += line(86, 58, 132, 46, 1.8);
  for (let i = 0; i < 5; i++) s += line(92 + i * 9, 50 - i * 2.4, 96 + i * 9, 62 - i * 2.4, 1.6);
  return { w: 220, h: 140, svg: s, parts: { panel: [40, 70, "l"], laces: [132, 46, "r"], pointed_end: [200, 44, "r"] } };
}
function basketball() {
  let s = circ(80, 80, 70, KC("#e87d2a", "#fff"), 'stroke-width="2"');
  s += line(10, 80, 150, 80, 1.6) + line(80, 10, 80, 150, 1.6);
  s += path("M30 30 Q56 80 30 130", "none", 'stroke-width="1.6"') + path("M130 30 Q104 80 130 130", "none", 'stroke-width="1.6"');
  return { w: 160, h: 160, svg: s, parts: {} };
}
function volleyball() {
  let s = circ(80, 80, 70, KC("#fff6d8", "#fff"), 'stroke-width="2"');
  s += path("M80 80 Q60 40 80 10 M80 80 Q120 70 146 96 M80 80 Q70 122 30 136", "none", 'stroke-width="1.6"');
  s += path("M72 44 Q96 22 130 40 M110 84 Q100 124 70 146 M62 96 Q26 90 12 62", "none", 'stroke-width="1.2"');
  return { w: 160, h: 160, svg: s, parts: {} };
}
function footballPitch() {
  const g = KC("#7cc26b", "#fff");
  let s = rect(10, 10, 300, 190, 0, g, 'stroke-width="2"') + line(160, 10, 160, 200, 1.6) + circ(160, 105, 28, "none", 'stroke-width="1.6"') + circ(160, 105, 2.4, "#000");
  for (const side of [0, 1]) {
    const x = side ? 310 : 10, d = side ? -1 : 1;
    s += rect(side ? 310 - 50 : 10, 50, 50, 110, 0, "none", 'stroke-width="1.6"') + rect(side ? 310 - 18 : 10, 80, 18, 50, 0, "none", 'stroke-width="1.6"');
    s += circ(x + d * 36, 105, 2.4, "#000") + rect(side ? 310 : 2, 90, 8, 30, 0, "#fff", 'stroke-width="1.6"');
    s += path(`M${x + d * 50} 88 A28 28 0 0 ${side ? 0 : 1} ${x + d * 50} 122`, "none", 'stroke-width="1.6"');
  }
  for (const [x, y, sw] of [[10, 10, "0 0 1 18 10"], [310, 10, "0 0 0 302 10"], [10, 200, "0 0 0 18 200"], [310, 200, "0 0 1 302 200"]]) s += path(`M${x} ${y + (y === 10 ? 8 : -8)} A8 8 ${sw}`, "none", 'stroke-width="1.2"');
  return { w: 320, h: 210, svg: s, parts: { touch_line: [100, 10, "l"], goal_line: [10, 30, "l"], halfway_line: [160, 180, "r"], centre_circle: [188, 105, "r"], penalty_area: [55, 160, "l"], goal_area: [24, 130, "l"], penalty_spot: [46, 105, "l"], goal: [314, 105, "r"], corner_arc: [302, 200, "r"] } };
}
function netballCourt() {
  const g = KC("#9fc6e8", "#fff");
  let s = rect(10, 10, 300, 160, 0, g, 'stroke-width="2"') + line(110, 10, 110, 170, 1.6) + line(210, 10, 210, 170, 1.6);
  s += circ(160, 90, 10, "none", 'stroke-width="1.6"');
  s += path("M10 40 A50 50 0 0 1 10 140", "none", 'stroke-width="1.6"') + path("M310 40 A50 50 0 0 0 310 140", "none", 'stroke-width="1.6"');
  s += circ(16, 90, 4, "#fff") + circ(304, 90, 4, "#fff");
  return { w: 320, h: 180, svg: s, parts: { goal_third: [40, 160, "l"], centre_third: [140, 30, "l"], centre_circle: [170, 90, "r"], goal_circle: [56, 70, "l"], goal_post: [16, 90, "l"], transverse_line: [210, 150, "r"] } };
}
function colourWheel() {
  const cols = [["red", "#e53935"], ["orange", "#fb8c00"], ["yellow", "#fdd835"], ["green", "#43a047"], ["blue", "#1e88e5"], ["violet", "#8e24aa"]];
  const shadesBW = ["#fff", "#e4e4e4", "#fff", "#d6d6d6", "#fff", "#e4e4e4"];
  let s = "";
  const parts = {};
  cols.forEach(([n, c], i) => {
    const a0 = ((i * 60 - 120) * Math.PI) / 180, a1 = (((i + 1) * 60 - 120) * Math.PI) / 180, am = (a0 + a1) / 2;
    s += path(`M110 110 L${r1(110 + 96 * Math.cos(a0))} ${r1(110 + 96 * Math.sin(a0))} A96 96 0 0 1 ${r1(110 + 96 * Math.cos(a1))} ${r1(110 + 96 * Math.sin(a1))} Z`, K === COLOR ? c : shadesBW[i]);
    parts[n] = [110 + 70 * Math.cos(am), 110 + 70 * Math.sin(am), Math.cos(am) >= 0 ? "r" : "l"];
  });
  return { w: 220, h: 220, svg: s, parts };
}

// ---------------- batch I: Agriculture (egg, bees, cuttings) ----------------
function eggStructure() {
  let s = path("M130 14 Q220 20 230 110 Q220 200 130 206 Q30 200 24 110 Q34 20 130 14 Z", KC("#f3e3c8", "#fff"), 'stroke-width="2.4"');
  s += path("M130 22 Q212 28 222 110 Q212 192 130 198 Q38 192 32 110 Q42 28 130 22 Z", KC("#f9f7ef", "#fff"), 'stroke-width="1"');
  s += path("M206 52 Q236 110 206 168 Q190 110 206 52 Z", "#fff", 'stroke-width="1"');
  s += circ(118, 110, 44, KC("#f6b400", "#d6d6d6"), 'stroke-width="1.6"') + ell(118, 76, 7, 4, "#fff", 'stroke-width="1"');
  s += path("M74 110 Q62 104 54 114 Q46 104 38 112", "none", 'stroke-width="1.6"') + path("M162 110 Q174 116 182 106 Q190 116 198 108", "none", 'stroke-width="1.6"');
  return { w: 250, h: 220, svg: s, parts: { shell: [130, 14, "r"], shell_membrane: [76, 32, "l"], air_space: [214, 110, "r"], albumen: [160, 170, "r"], yolk: [118, 128, "l"], chalaza: [46, 112, "l"], germinal_disc: [118, 76, "r"] } };
}
function beehive() {
  const w = KC("#e6b979", "#fff");
  let s = path("M20 50 L260 50 L230 160 L50 160 Z", w, 'stroke-width="2"');
  s += path("M12 50 L140 14 L268 50 Z", KC("#9aa4b1", "#e4e4e4"), 'stroke-width="2"');
  for (let x = 40; x < 250; x += 20) s += line(x, 50, x, 46, 1.2);
  s += rect(120, 140, 40, 6, 1, "#000");
  s += line(4, 4, 30, 50, 2) + line(276, 4, 250, 50, 2) + line(0, 4, 280, 4, 1.4);
  s += line(60, 160, 50, 230, 3) + line(220, 160, 230, 230, 3);
  s += groundHatch(20, 260, 230);
  const bee = (x, y) => ell(x, y, 5, 3, KC("#f0b429", "#fff"), 'stroke-width="1"') + ell(x - 1, y - 4, 3, 2, "#fff", 'stroke-width="0.8"');
  s += bee(150, 130) + bee(176, 124) + bee(194, 136);
  return { w: 284, h: 240, svg: s, parts: { roof: [80, 30, "l"], top_bars: [240, 48, "r"], hive_body: [60, 110, "l"], entrance: [160, 143, "r"], wire_hanger: [270, 20, "r"], stand: [228, 210, "r"] } };
}
function stemCutting() {
  const soil = KC("#8a5a2b", "#d6d6d6"), g = KC("#4caf50", "#fff");
  let s = path("M40 120 L180 120 L168 230 L52 230 Z", KC("#c8553d", "#fff"), 'stroke-width="2"');
  s += shade("M44 130 L176 130 L166 226 L54 226 Z", soil) + line(44, 130, 176, 130, 1.2);
  s += line(110, 210, 110, 34, 5);
  s += path("M106 216 L114 206", "none", 'stroke-width="2"');
  for (const y of [70, 104, 160, 190]) s += line(104, y, 116, y, 1.8);
  s += rell(132, 50, 20, 8, -30, g, 'stroke-width="1.4"') + rell(88, 84, 20, 8, 30, g, 'stroke-width="1.4"');
  s += path("M110 210 Q94 220 84 222 M110 210 Q126 222 138 220 M110 200 Q98 206 90 204", "none", 'stroke-width="1"');
  return { w: 220, h: 240, svg: s, parts: { leaves: [148, 40, "r"], node: [116, 104, "r"], internode: [110, 132, "r"], slanting_cut: [114, 212, "r"], new_roots: [84, 222, "l"], rooting_medium: [60, 170, "l"] } };
}

export const PICTURES = {
  ...Object.fromEntries(Object.entries(DRAWN_LIST).map(([id, [name, group]]) => [id, { name, group, draw: drawn(id), parts: {} }])),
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
Object.assign(PICTURES, {
  sufuria: { name: "Sufuria (cooking pot)", group: "home", draw: sufuria, parts: { rim: "Rim", body: "Body", base: "Base" } },
  frying_pan: { name: "Frying pan", group: "home", draw: fryingPan, parts: { pan: "Pan", handle: "Handle" } },
  charcoal_jiko: { name: "Charcoal jiko", group: "home", draw: charcoalJiko, parts: { pot_rest: "Pot rest", charcoal: "Burning charcoal", grate: "Grate", door: "Air door (ash door)", body: "Metal body", legs: "Legs" } },
  basin: { name: "Basin of water", group: "home", draw: basin, parts: { water: "Water", basin: "Basin" } },
  clothesline: { name: "Clothesline", group: "home", draw: clothesline, parts: { line: "Line (wire or rope)", peg: "Peg", cloth: "Cloth drying", post: "Post" } },
  needle_thread: { name: "Needle and thread", group: "home", draw: needleThread, parts: { point: "Point", eye: "Eye", thread: "Thread" } },
  crochet_hook: { name: "Crochet hook", group: "home", draw: crochetHook, parts: { hook: "Hook", shaft: "Shaft", grip: "Grip" } },
  stitch_running: { name: "Running stitch", group: "home", draw: stitchStrip("running"), parts: { stitch: "Stitch", fabric: "Fabric" } },
  stitch_back: { name: "Back stitch", group: "home", draw: stitchStrip("back"), parts: { stitch: "Stitch", fabric: "Fabric" } },
  stitch_tacking_even: { name: "Even tacking stitch", group: "home", draw: stitchStrip("tacking_even"), parts: { stitch: "Stitch", fabric: "Fabric" } },
  stitch_tacking_uneven: { name: "Uneven tacking stitch", group: "home", draw: stitchStrip("tacking_uneven"), parts: { stitch: "Stitch", fabric: "Fabric" } },
  scarecrow: { name: "Scarecrow", group: "farm", draw: scarecrow, parts: { hat: "Hat", head: "Head", arms: "Arms (cross stick)", clothes: "Old clothes", pole: "Pole" } },
  compost_heap: { name: "Compost heap", group: "structures", draw: compostHeap, parts: { stick: "Testing stick", topsoil: "Topsoil", manure: "Animal manure", green: "Green materials", dry: "Dry materials", base: "Maize stalks or twigs" } },
  nursery_bed: { name: "Nursery bed with shade", group: "structures", draw: nurseryBed, parts: { shade: "Shade", post: "Post", seedlings: "Seedlings", bed: "Nursery bed" } },
  seedbed_raised: { name: "Raised seedbed", group: "structures", draw: seedbed(24), parts: { bed: "Seedbed", ground: "Ground level" } },
  seedbed_sunken: { name: "Sunken seedbed", group: "structures", draw: seedbed(-24), parts: { bed: "Seedbed", ground: "Ground level" } },
  seedbed_flat: { name: "Flat seedbed", group: "structures", draw: seedbed(0), parts: { bed: "Seedbed", ground: "Ground level" } },
  bottle_drip: { name: "Bottle drip irrigation", group: "structures", draw: bottleDrip, parts: { bottle: "Bottle", water: "Water", drip: "Water drops", plant: "Plant", soil: "Soil" } },
  moist_bed_garden: { name: "Moist bed garden", group: "structures", draw: moistBedGarden, parts: { crop: "Crop", mulch: "Mulch", soil: "Soil mixed with manure", polythene: "Polythene sheet", ground: "Ground" } },
  tyre_garden: { name: "Vertical (tyre) garden", group: "structures", draw: tyreGarden, parts: { crops: "Crops", soil: "Soil", tyre: "Old tyre" } },
  rabbit_hutch: { name: "Rabbit hutch", group: "structures", draw: rabbitHutch, parts: { roof: "Roof", wire_mesh: "Wire mesh", door: "Door", floor: "Raised floor", legs: "Legs" } },
  weather_sunny: { name: "Sunny", group: "environment", draw: weather("sunny"), parts: {} },
  weather_cloudy: { name: "Cloudy", group: "environment", draw: weather("cloudy"), parts: {} },
  weather_partly: { name: "Partly cloudy", group: "environment", draw: weather("partly"), parts: {} },
  weather_rainy: { name: "Rainy", group: "environment", draw: weather("rainy"), parts: {} },
  weather_windy: { name: "Windy", group: "environment", draw: weather("windy"), parts: {} },
  plant_parts: { name: "Parts of a plant", group: "environment", draw: plantParts, parts: { flower: "Flower", fruit: "Fruit", leaf: "Leaf", stem: "Stem", roots: "Roots" } },
  kenya_flag: { name: "Kenya National Flag", group: "environment", draw: kenyaFlag, parts: { black: "Black band", white: "White stripe", red: "Red band", green: "Green band", shield: "Shield", spears: "Spears" } },
  water_tank: { name: "Water tank", group: "environment", draw: waterTank, parts: { lid: "Lid", tank: "Tank", tap: "Tap", stand: "Stand" } },
  jerrycan: { name: "Jerrycan", group: "environment", draw: jerrycan, parts: { cap: "Cap", handle: "Handle", body: "Body" } },
  clay_pot: { name: "Clay pot", group: "environment", draw: claypot, parts: { cover: "Cover", neck: "Neck", pot: "Pot" } },
  candle: { name: "Candle", group: "environment", draw: candle, parts: { flame: "Flame", wick: "Wick", wax: "Wax" } },
  lantern: { name: "Hurricane lamp", group: "environment", draw: lantern, parts: { handle: "Handle", glass: "Glass", flame: "Flame", tank: "Paraffin tank", knob: "Knob (raises the wick)" } },
  sign_stop: { name: "Stop sign", group: "environment", draw: signStop, parts: {} },
  sign_crossing: { name: "Pedestrian crossing sign", group: "environment", draw: signCrossing, parts: {} },
  zebra_crossing: { name: "Zebra crossing", group: "environment", draw: zebraCrossing, parts: { stripes: "Stripes", road: "Road", pavement: "Pavement" } },
  drum: { name: "Drum", group: "arts", draw: drum, parts: { skin: "Skin (membrane)", laces: "Laces", body: "Wooden body" } },
  kayamba: { name: "Kayamba (rattle)", group: "arts", draw: kayamba, parts: { frame: "Frame", reeds: "Reeds", seeds: "Seeds inside" } },
  shaker: { name: "Gourd shaker", group: "arts", draw: shaker, parts: { gourd: "Gourd", seeds: "Seeds or pebbles", handle: "Handle" } },
  fiddle: { name: "One-string fiddle", group: "arts", draw: fiddle, parts: { neck: "Neck", string: "String", peg: "Tuning peg", resonator: "Resonator", skin: "Skin", bow: "Bow" } },
  descant_recorder: { name: "Descant recorder", group: "arts", draw: recorder, parts: { mouthpiece: "Mouthpiece", window: "Window", finger_holes: "Finger holes", head_joint: "Head joint", bell: "Bell (foot joint)" } },
  horn: { name: "Horn (side-blown)", group: "arts", draw: horn, parts: { mouth_hole: "Mouth hole", bell: "Bell (open end)", tip: "Tip" } },
  line_straight: { name: "Straight line", group: "arts", draw: lineKind("straight"), parts: {} },
  line_curved: { name: "Curved line", group: "arts", draw: lineKind("curved"), parts: {} },
  line_zigzag: { name: "Zigzag line", group: "arts", draw: lineKind("zigzag"), parts: {} },
  line_wavy: { name: "Wavy line", group: "arts", draw: lineKind("wavy"), parts: {} },
  line_dotted: { name: "Dotted line", group: "arts", draw: lineKind("dotted"), parts: {} },
  line_spiral: { name: "Spiral line", group: "arts", draw: lineKind("spiral"), parts: {} },
  shape_circle: { name: "Circle", group: "arts", draw: shapeKind("circle"), parts: {} },
  shape_square: { name: "Square", group: "arts", draw: shapeKind("square"), parts: {} },
  shape_triangle: { name: "Triangle", group: "arts", draw: shapeKind("triangle"), parts: {} },
  shape_rectangle: { name: "Rectangle", group: "arts", draw: shapeKind("rectangle"), parts: {} },
  shape_oval: { name: "Oval", group: "arts", draw: shapeKind("oval"), parts: {} },
  rounders_bat: { name: "Rounders bat", group: "arts", draw: roundersBat, parts: { handle: "Handle", barrel: "Barrel (hitting end)" } },
  relay_baton: { name: "Relay baton", group: "arts", draw: relayBaton, parts: {} },
});
Object.assign(PICTURES, {
  cow: { name: "Cow", group: "animals", draw: cow, parts: { horns: "Horns", udder: "Udder", tail: "Tail", hooves: "Hooves" } },
  goat: { name: "Goat", group: "animals", draw: goat, parts: { horns: "Horns", beard: "Beard", tail: "Tail" } },
  sheep: { name: "Sheep", group: "animals", draw: sheep, parts: { wool: "Wool", head: "Head" } },
  chicken: { name: "Hen (chicken)", group: "animals", draw: chicken, parts: { comb: "Comb", beak: "Beak", wattle: "Wattle", wing: "Wing", tail: "Tail feathers" } },
  rabbit: { name: "Rabbit", group: "animals", draw: rabbit, parts: { ears: "Ears", tail: "Tail", whiskers: "Whiskers" } },
  donkey: { name: "Donkey", group: "animals", draw: donkey, parts: { ears: "Ears", mane: "Mane", tail: "Tail", hooves: "Hooves" } },
  pig: { name: "Pig", group: "animals", draw: pig, parts: { snout: "Snout", ears: "Ears", tail: "Curly tail" } },
  camel: { name: "Camel", group: "animals", draw: camel, parts: { hump: "Hump", neck: "Long neck", legs: "Legs" } },
  dog: { name: "Dog", group: "animals", draw: dog, parts: { ears: "Ears", nose: "Nose", tail: "Tail" } },
  cat: { name: "Cat", group: "animals", draw: cat, parts: { ears: "Ears", whiskers: "Whiskers", tail: "Tail" } },
  fish: { name: "Fish", group: "animals", draw: fish, parts: { tail: "Tail fin", fins: "Fins", gills: "Gill cover", eye: "Eye" } },
  bee: { name: "Bee", group: "animals", draw: bee, parts: { wings: "Wings", sting: "Sting", antennae: "Feelers (antennae)" } },
  bird: { name: "Bird", group: "animals", draw: bird, parts: { beak: "Beak", wing: "Wing", tail: "Tail" } },
  monkey: { name: "Monkey", group: "animals", draw: monkey, parts: { tail: "Tail", face: "Face" } },
  rat: { name: "Rat", group: "animals", draw: rat, parts: { ear: "Ear", tail: "Tail", whiskers: "Whiskers" } },
  maize_cob: { name: "Maize cob", group: "food", draw: maizeCob, parts: { grains: "Grains", husk: "Husk" } },
  banana: { name: "Banana", group: "food", draw: banana, parts: {} },
  mango: { name: "Mango", group: "food", draw: mango, parts: {} },
  shirt: { name: "Shirt", group: "everyday", draw: traced("shirt"), parts: {} },
  dress: { name: "Dress", group: "everyday", draw: traced("dress"), parts: {} },
  hat: { name: "Hat", group: "everyday", draw: traced("hat"), parts: {} },
  shoe: { name: "Shoe", group: "everyday", draw: traced("shoe"), parts: {} },
  jug: { name: "Jug", group: "everyday", draw: traced("jug"), parts: {} },
  spoon: { name: "Spoon", group: "everyday", draw: traced("spoon"), parts: {} },
  plate: { name: "Plate", group: "everyday", draw: traced("plate"), parts: {} },
  cup: { name: "Cup", group: "everyday", draw: traced("cup"), parts: {} },
  star: { name: "Star", group: "everyday", draw: traced("star"), parts: {} },
  sun: { name: "Sun", group: "everyday", draw: traced("sun"), parts: {} },
  moon: { name: "Moon", group: "everyday", draw: traced("moon"), parts: {} },
  tree: { name: "Tree", group: "everyday", draw: traced("tree"), parts: {} },
  flower: { name: "Flower", group: "everyday", draw: traced("flower"), parts: {} },
  house: { name: "House", group: "everyday", draw: traced("house"), parts: {} },
  chair: { name: "Chair", group: "everyday", draw: traced("chair"), parts: {} },
  table: { name: "Table", group: "everyday", draw: traced("table"), parts: {} },
  bed: { name: "Bed", group: "everyday", draw: traced("bed"), parts: {} },
  broom: { name: "Broom", group: "everyday", draw: traced("broom"), parts: {} },
  comb: { name: "Comb", group: "everyday", draw: traced("comb"), parts: {} },
  toothbrush: { name: "Toothbrush", group: "everyday", draw: traced("toothbrush"), parts: {} },
  umbrella: { name: "Umbrella", group: "everyday", draw: traced("umbrella"), parts: {} },
  car: { name: "Car", group: "everyday", draw: traced("car"), parts: {} },
  van: { name: "Van", group: "everyday", draw: traced("van"), parts: {} },
  bus: { name: "Bus", group: "everyday", draw: traced("bus"), parts: {} },
  bicycle: { name: "Bicycle", group: "everyday", draw: traced("bicycle"), parts: {} },
  ball: { name: "Ball", group: "everyday", draw: traced("ball"), parts: {} },
  doll: { name: "Doll", group: "everyday", draw: traced("doll"), parts: {} },
  kite: { name: "Kite", group: "everyday", draw: traced("kite"), parts: {} },
  book: { name: "Book", group: "everyday", draw: traced("book"), parts: {} },
  pencil: { name: "Pencil", group: "everyday", draw: traced("pencil"), parts: {} },
  school_bag: { name: "School bag", group: "everyday", draw: traced("school_bag"), parts: {} },
  eye: { name: "Eye", group: "everyday", draw: traced("eye"), parts: {} },
  ear: { name: "Ear", group: "everyday", draw: traced("ear"), parts: {} },
  nose: { name: "Nose", group: "everyday", draw: traced("nose"), parts: {} },
  mouth: { name: "Mouth", group: "everyday", draw: traced("mouth"), parts: {} },
  teeth: { name: "Teeth", group: "everyday", draw: traced("teeth"), parts: {} },
  hand: { name: "Hand", group: "everyday", draw: traced("hand"), parts: {} },
  leg: { name: "Leg", group: "everyday", draw: traced("leg"), parts: {} },

  orange: { name: "Orange", group: "food", draw: orange, parts: {} },
  tomato: { name: "Tomato", group: "food", draw: tomato, parts: {} },
  carrot: { name: "Carrot", group: "food", draw: carrot, parts: {} },
  cabbage: { name: "Cabbage", group: "food", draw: cabbage, parts: {} },
  kale: { name: "Sukuma wiki (kale)", group: "food", draw: kale, parts: {} },
  beans: { name: "Beans", group: "food", draw: beans, parts: {} },
  egg: { name: "Egg", group: "food", draw: egg, parts: {} },
  milk: { name: "Glass of milk", group: "food", draw: milk, parts: { milk: "Milk", glass: "Glass" } },
  bread: { name: "Bread", group: "food", draw: bread, parts: {} },
  sweet_potato: { name: "Sweet potato", group: "food", draw: sweetPotato, parts: {} },
  avocado: { name: "Avocado", group: "food", draw: avocado, parts: {} },
  ugali_plate: { name: "Ugali and sukuma wiki", group: "food", draw: ugaliPlate, parts: { ugali: "Ugali", plate: "Plate", sukuma: "Sukuma wiki" } },
  meat: { name: "Meat", group: "food", draw: meat, parts: {} },
  person_standing: { name: "Standing", group: "people", draw: pose("standing"), parts: {} },
  person_stretching: { name: "Stretching up", group: "people", draw: pose("stretching"), parts: {} },
  person_jumping: { name: "Jumping", group: "people", draw: pose("jumping"), parts: {} },
  person_hopping: { name: "Hopping on one leg", group: "people", draw: pose("hopping"), parts: {} },
  person_skipping: { name: "Skipping with a rope", group: "people", draw: pose("skipping"), parts: {} },
  person_kicking: { name: "Kicking a ball", group: "people", draw: pose("kicking"), parts: {} },
  person_throwing: { name: "Throwing a ball", group: "people", draw: pose("throwing"), parts: {} },
  person_catching: { name: "Catching a ball", group: "people", draw: pose("catching"), parts: {} },
  person_dribbling: { name: "Dribbling a ball", group: "people", draw: pose("dribbling"), parts: {} },
  person_turning: { name: "Turning", group: "people", draw: pose("turning"), parts: {} },
  person_pushing: { name: "Pushing", group: "people", draw: pose("pushing"), parts: {} },
  person_pulling: { name: "Pulling a rope", group: "people", draw: pose("pulling"), parts: {} },
  person_t_balance: { name: "T-balance", group: "people", draw: pose("t_balance"), parts: {} },
  person_v_balance: { name: "V-balance", group: "people", draw: pose("v_balance"), parts: {} },
  person_swan_balance: { name: "Swan balance", group: "people", draw: pose("swan_balance"), parts: {} },
  person_crab_balance: { name: "Crab balance", group: "people", draw: pose("crab_balance"), parts: {} },
  person_forward_roll: { name: "Forward roll", group: "people", draw: pose("forward_roll"), parts: {} },
  person_log_roll: { name: "Log roll", group: "people", draw: pose("log_roll"), parts: {} },
  person_side_roll: { name: "Side roll", group: "people", draw: pose("side_roll"), parts: {} },
  person_cartwheel: { name: "Cartwheel", group: "people", draw: pose("cartwheel"), parts: {} },
  person_sprint_start: { name: "Crouch start (sprint)", group: "people", draw: pose("sprint_start"), parts: {} },
  person_sprinting: { name: "Sprinting", group: "people", draw: pose("sprinting"), parts: {} },
  person_long_jump: { name: "Long jump (sail in the air)", group: "people", draw: pose("long_jump"), parts: {} },
  person_high_jump: { name: "High jump (scissors)", group: "people", draw: pose("high_jump"), parts: {} },
  person_front_crawl: { name: "Front crawl (swimming)", group: "people", draw: pose("front_crawl"), parts: {} },
  person_breaststroke: { name: "Breaststroke (swimming)", group: "people", draw: pose("breaststroke"), parts: {} },
  person_chest_pass: { name: "Chest pass (netball)", group: "people", draw: pose("chest_pass"), parts: {} },
  person_shooting: { name: "Shooting (netball)", group: "people", draw: pose("shooting"), parts: {} },
  person_underarm_serve: { name: "Underarm serve (volleyball)", group: "people", draw: pose("underarm_serve"), parts: {} },
  person_dig_pass: { name: "Dig pass (volleyball)", group: "people", draw: pose("dig_pass"), parts: {} },
  person_batting: { name: "Batting (rounders)", group: "people", draw: pose("batting"), parts: {} },
  person_goalkeeping: { name: "Goalkeeping (football)", group: "people", draw: pose("goalkeeping"), parts: {} },
  person_baton_exchange: { name: "Baton exchange (relay)", group: "people", draw: pose("baton_exchange"), parts: {} },
  person_washing_hands: { name: "Washing hands", group: "people", draw: pose("washing_hands"), parts: {} },
  person_brushing_teeth: { name: "Brushing teeth", group: "people", draw: pose("brushing_teeth"), parts: {} },
  person_sweeping: { name: "Sweeping", group: "people", draw: pose("sweeping"), parts: {} },
});

// Batch F: computer hardware, weather instruments, teeth, flower, leaf and cells.
Object.assign(PICTURES, {
  monitor: { name: "Monitor", group: "computer", draw: monitor, parts: { screen: "Screen", frame: "Frame", power_button: "Power button", stand: "Stand", base: "Base" } },
  keyboard: { name: "Keyboard", group: "computer", draw: keyboard, parts: { function_keys: "Function keys", letter_keys: "Letter (typing) keys", enter_key: "Enter key", space_bar: "Space bar", cable: "Cable" } },
  mouse: { name: "Mouse", group: "computer", draw: mouse, parts: { left_button: "Left button", scroll_wheel: "Scroll wheel", right_button: "Right button", body: "Body", cable: "Cable" } },
  system_unit: { name: "System unit", group: "computer", draw: systemUnit, parts: { optical_drive: "Optical (DVD) drive", power_button: "Power button", reset_button: "Reset button", usb_ports: "USB ports", air_vents: "Air vents", case: "Case" } },
  printer: { name: "Printer", group: "computer", draw: printer, parts: { paper_tray: "Paper tray", paper: "Paper", control_panel: "Control panel", paper_slot: "Paper slot", output_tray: "Output tray" } },
  flash_disk: { name: "Flash disk", group: "computer", draw: flashDisk, parts: { usb_connector: "USB connector", body: "Body", light: "Light", key_ring_hole: "Key-ring hole" } },
  scanner: { name: "Scanner", group: "computer", draw: scanner, parts: { lid: "Lid", glass: "Glass", button: "Button", body: "Body" } },
  speakers: { name: "Speakers", group: "computer", draw: speakers, parts: { tweeter: "Small speaker (tweeter)", speaker_cone: "Speaker cone", cabinet: "Cabinet", cable: "Cable" } },
  microphone: { name: "Microphone", group: "computer", draw: microphone, parts: { mesh_head: "Mesh head", switch: "On and off switch", handle: "Handle", cable: "Cable" } },
  webcam: { name: "Web camera", group: "computer", draw: webcam, parts: { lens: "Lens", light: "Light", body: "Body", clip: "Clip" } },
  rain_gauge: { name: "Rain gauge", group: "weather", draw: rainGauge, parts: { funnel: "Funnel", outer_case: "Outer case", collecting_bottle: "Collecting bottle", rain_water: "Rain water", ground_level: "Ground level" } },
  wind_vane: { name: "Wind vane", group: "weather", draw: windVane, parts: { arrow_head: "Arrow head (pointer)", tail: "Tail", pivot: "Pivot", compass_points: "Compass points", pole: "Pole" } },
  windsock: { name: "Windsock", group: "weather", draw: windsock, parts: { ring: "Ring", sock: "Sock", open_end: "Open end", pole: "Pole" } },
  stevenson_screen: { name: "Stevenson screen", group: "weather", draw: stevensonScreen, parts: { roof: "Roof", louvres: "Louvres (slanting slats)", door: "Door", legs: "Legs" } },
  tooth_incisor: { name: "Incisor", group: "biology", draw: incisor, parts: { chisel_edge: "Chisel-shaped edge", crown: "Crown", gum_level: "Gum level", root: "Root" } },
  tooth_canine: { name: "Canine", group: "biology", draw: canine, parts: { pointed_cusp: "Pointed cusp", crown: "Crown", gum_level: "Gum level", root: "Root" } },
  tooth_premolar: { name: "Premolar", group: "biology", draw: premolar, parts: { cusps: "Cusps", crown: "Crown", gum_level: "Gum level", two_roots: "Two roots" } },
  tooth_molar: { name: "Molar", group: "biology", draw: molar, parts: { cusps: "Cusps", crown: "Crown", gum_level: "Gum level", roots: "Roots" } },
  tooth_section: { name: "Section of a tooth", group: "biology", draw: toothSection, parts: { enamel: "Enamel", dentine: "Dentine", gum: "Gum", pulp_cavity: "Pulp cavity", cement: "Cement", jaw_bone: "Jaw bone", blood_vessels_and_nerves: "Blood vessels and nerves" } },
  flower_section: { name: "Section of a flower", group: "biology", draw: flowerSection, parts: { stigma: "Stigma", style: "Style", ovary: "Ovary", ovule: "Ovule", anther: "Anther", filament: "Filament", petal: "Petal", sepal: "Sepal", receptacle: "Receptacle", flower_stalk: "Flower stalk" } },
  leaf_outside: { name: "Outside of a leaf", group: "biology", draw: leafOutside, parts: { apex: "Apex (tip)", margin: "Margin (edge)", lamina: "Lamina (leaf blade)", midrib: "Midrib", vein: "Vein", petiole: "Petiole (leaf stalk)" } },
  plant_cell: { name: "Plant cell", group: "biology", draw: plantCell, parts: { cell_wall: "Cell wall", cell_membrane: "Cell membrane", cytoplasm: "Cytoplasm", nucleus: "Nucleus", vacuole: "Large vacuole", chloroplast: "Chloroplast" } },
  animal_cell: { name: "Animal cell", group: "biology", draw: animalCell, parts: { cell_membrane: "Cell membrane", cytoplasm: "Cytoplasm", nucleus: "Nucleus", small_vacuole: "Small vacuole" } },
});

// Batch G: body systems, leaf section, chloroplast, fern, moss, small animals, crop practices, seams, grafting.
Object.assign(PICTURES, {
  digestive_system: { name: "Human digestive system", group: "biology", draw: digestiveSystem, parts: { mouth: "Mouth", gullet: "Gullet (oesophagus)", liver: "Liver", gall_bladder: "Gall bladder", stomach: "Stomach", pancreas: "Pancreas", small_intestine: "Small intestine", large_intestine: "Large intestine", appendix: "Appendix", rectum: "Rectum", anus: "Anus" } },
  urinary_system: { name: "Human urinary system", group: "biology", draw: urinarySystem, parts: { kidney: "Kidney", blood_vessels: "Blood vessels", ureter: "Ureter", bladder: "Bladder", urethra: "Urethra" } },
  female_reproductive: { name: "Female reproductive system (front view)", group: "biology", draw: femaleReproductive, parts: { ovary: "Ovary", oviduct: "Oviduct (fallopian tube)", funnel: "Funnel", uterus: "Uterus (womb)", uterus_lining: "Lining of the uterus", cervix: "Cervix", vagina: "Vagina" } },
  male_reproductive: { name: "Male reproductive system (front view)", group: "biology", draw: maleReproductive, parts: { bladder: "Bladder", seminal_vesicle: "Seminal vesicle", prostate_gland: "Prostate gland", sperm_duct: "Sperm duct", urethra: "Urethra", penis: "Penis", epididymis: "Epididymis", testis: "Testis", scrotum: "Scrotum" } },
  skin_section: { name: "Section of the skin", group: "biology", draw: skinSection, parts: { hair: "Hair", epidermis: "Epidermis", dermis: "Dermis", fat_layer: "Fat layer", hair_follicle: "Hair follicle", sebaceous_gland: "Oil (sebaceous) gland", sweat_pore: "Sweat pore", sweat_duct: "Sweat duct", sweat_gland: "Sweat gland", blood_vessels: "Blood vessels", nerve_ending: "Nerve ending" } },
  leaf_section: { name: "Section of a leaf", group: "biology", draw: leafSection, parts: { cuticle: "Cuticle", upper_epidermis: "Upper epidermis", palisade_layer: "Palisade layer", spongy_layer: "Spongy layer", vein: "Vein (xylem and phloem)", air_space: "Air space", guard_cell: "Guard cell", stoma: "Stoma", lower_epidermis: "Lower epidermis" } },
  chloroplast: { name: "Chloroplast", group: "biology", draw: chloroplast, parts: { double_membrane: "Double membrane", granum: "Granum", lamella: "Lamella", starch_grain: "Starch grain", stroma: "Stroma" } },
  fern: { name: "Fern", group: "biology", draw: fern, parts: { frond: "Frond (leaf)", leaflet: "Leaflet", young_leaf: "Young coiled leaf", underground_stem: "Underground stem (rhizome)", roots: "Roots" } },
  moss: { name: "Moss", group: "biology", draw: moss, parts: { capsule: "Capsule (spore case)", stalk: "Stalk", leafy_stem: "Leafy stem", rhizoids: "Rhizoids" } },
  earthworm: { name: "Earthworm", group: "animals", draw: earthworm, parts: { head_end: "Head end", saddle: "Saddle (clitellum)", segments: "Segments (rings)" } },
  snail: { name: "Snail", group: "animals", draw: snail, parts: { shell: "Shell", tentacles: "Tentacles with eyes", foot: "Muscular foot" } },
  spider: { name: "Spider", group: "animals", draw: spider, parts: { legs: "Eight legs", abdomen: "Abdomen", head_and_thorax: "Head and thorax" } },
  butterfly: { name: "Butterfly", group: "animals", draw: butterfly, parts: { wings: "Wings", antennae: "Feelers (antennae)", body: "Body" } },
  frog: { name: "Frog", group: "animals", draw: frog, parts: { eye: "Eye", eardrum: "Eardrum", wet_skin: "Smooth wet skin", front_leg: "Front leg", back_leg: "Long back leg", webbed_foot: "Webbed foot" } },
  lizard: { name: "Lizard", group: "animals", draw: lizard, parts: { head: "Head", scaly_skin: "Dry scaly skin", legs: "Legs", claws: "Claws", tail: "Tail" } },
  snake: { name: "Snake", group: "animals", draw: snake, parts: { head: "Head", forked_tongue: "Forked tongue", scaly_skin: "Dry scaly skin", tail: "Tail" } },
  thinning: { name: "Thinning", group: "crops", draw: thinning, parts: { crowded_seedlings: "Too many seedlings in one hole", one_seedling_left: "One strong seedling left" } },
  gapping: { name: "Gapping", group: "crops", draw: gapping, parts: { gap: "Gap where a seedling died", new_seedling: "New seedling planted" } },
  earthing_up: { name: "Earthing up", group: "crops", draw: earthingUp, parts: { stem: "Stem", soil_heaped: "Soil heaped round the stem", ground_level: "Ground level" } },
  whip_tongue_graft: { name: "Whip and tongue grafting", group: "crops", draw: whipTongueGraft, parts: { scion: "Scion", bud: "Bud", tongue: "Tongue", stock: "Stock (rootstock)", tying_material: "Tying material" } },
  cleft_graft: { name: "Cleft grafting", group: "crops", draw: cleftGraft, parts: { scion: "Scion", wedge: "Wedge-shaped cut", cleft: "Cleft (split)", stock: "Stock (rootstock)", tying_material: "Tying material" } },
  plain_seam: { name: "Plain seam (cross-section)", group: "home", draw: plainSeam, parts: { fabric: "Fabric", stitching: "Stitching", seam_allowance: "Seam allowance", raw_edge: "Raw edge" } },
  french_seam: { name: "French seam (cross-section)", group: "home", draw: frenchSeam, parts: { fabric: "Fabric", second_stitching: "Second stitching", raw_edges_inside: "Raw edges enclosed", first_stitching: "First stitching" } },
});

// Batch H: music, Science and Technology 6, Social Studies earth pictures, knitting and crop pests.
Object.assign(PICTURES, {
  note_semibreve: { name: "Semibreve", group: "music", draw: note("semibreve"), parts: {} },
  note_minim: { name: "Minim", group: "music", draw: note("minim"), parts: {} },
  note_crotchet: { name: "Crotchet", group: "music", draw: note("crotchet"), parts: {} },
  note_quaver: { name: "Quaver", group: "music", draw: note("quaver"), parts: {} },
  note_quaver_pair: { name: "A pair of quavers", group: "music", draw: note("pair"), parts: {} },
  note_dotted_minim: { name: "Dotted minim", group: "music", draw: note("dotted minim"), parts: {} },
  note_dotted_crotchet: { name: "Dotted crotchet", group: "music", draw: note("dotted crotchet"), parts: {} },
  rest_semibreve: { name: "Semibreve rest", group: "music", draw: rest("semibreve"), parts: {} },
  rest_minim: { name: "Minim rest", group: "music", draw: rest("minim"), parts: {} },
  rest_crotchet: { name: "Crotchet rest", group: "music", draw: rest("crotchet"), parts: {} },
  rest_quaver: { name: "Quaver rest", group: "music", draw: rest("quaver"), parts: {} },
  staff_treble: { name: "Treble staff (lines and spaces)", group: "music", draw: staff("treble"), parts: staffParts(["E", "F", "G", "A", "B", "C", "D", "E", "F"], true) },
  staff_bass: { name: "Bass staff (lines and spaces)", group: "music", draw: staff("bass"), parts: staffParts(["G", "A", "B", "C", "D", "E", "F", "G", "A"], true) },
  piano_keyboard: { name: "Piano keyboard (one octave)", group: "music", draw: pianoKeyboard, parts: { middle_c: "Middle C", d: "D", e: "E", black_key: "Black key", f: "F", g: "G", a: "A", b: "B" } },
  heart_section: { name: "Section of the human heart", group: "biology", draw: heartSection, parts: { vena_cava: "Vena cava", pulmonary_artery: "Pulmonary artery", aorta: "Aorta", pulmonary_vein: "Pulmonary vein", right_atrium: "Right atrium", valve: "Valve", right_ventricle: "Right ventricle", left_atrium: "Left atrium", septum: "Septum (middle wall)", left_ventricle: "Left ventricle" } },
  blood_vessels: { name: "Artery, vein and capillary (cut across)", group: "biology", draw: bloodVessels, parts: { artery: "Artery", thick_wall: "Thick muscular wall", vein: "Vein", capillary: "Capillary" } },
  mushroom: { name: "Mushroom", group: "biology", draw: mushroom, parts: { cap: "Cap", gills: "Gills", ring: "Ring", stalk: "Stalk", hyphae: "Hyphae (threads)" } },
  bread_mould: { name: "Bread mould", group: "biology", draw: breadMould, parts: { sporangium: "Spore case (sporangium)", stalk: "Stalk", hyphae: "Hyphae (threads)", rhizoids: "Rhizoids", bread: "Bread" } },
  millipede: { name: "Millipede", group: "animals", draw: millipede, parts: { head: "Head", segments: "Body segments", legs: "Two pairs of legs on each segment" } },
  centipede: { name: "Centipede", group: "animals", draw: centipede, parts: { head: "Head", poison_claws: "Poison claws", body_segments: "Flat body segments", one_pair_of_legs: "One pair of legs on each segment" } },
  tick: { name: "Tick", group: "animals", draw: tick, parts: { mouthparts: "Mouthparts", body: "Body", eight_legs: "Eight legs" } },
  lever_second: { name: "Second-class lever", group: "physics", draw: leverClass("second"), parts: { load: "Load", effort: "Effort", fulcrum: "Fulcrum (pivot)", lever: "Lever" } },
  lever_third: { name: "Third-class lever", group: "physics", draw: leverClass("third"), parts: { load: "Load", effort: "Effort", fulcrum: "Fulcrum (pivot)", lever: "Lever" } },
  plane_mirror: { name: "Reflection on a plane mirror", group: "physics", draw: planeMirror, parts: { incident_ray: "Incident ray", reflected_ray: "Reflected ray", normal: "Normal", mirror: "Plane mirror", angle_of_incidence: "Angle of incidence", angle_of_reflection: "Angle of reflection" } },
  light_straight: { name: "Light travels in a straight line", group: "physics", draw: lightStraight, parts: { candle: "Candle", card: "Card", hole: "Hole", eye: "Eye" } },
  inclined_plane: { name: "Slope (inclined plane)", group: "physics", draw: inclinedPlane, parts: { load: "Load", effort: "Effort", slope: "Slope", height: "Height" } },
  solar_system: { name: "The solar system", group: "earth", draw: solarSystem, parts: { sun: "Sun", mercury: "Mercury", venus: "Venus", earth: "Earth", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune" } },
  earth_layers: { name: "Inside the earth", group: "earth", draw: earthLayers, parts: { crust: "Crust", mantle: "Mantle", outer_core: "Outer core", inner_core: "Inner core" } },
  normal_fault: { name: "Normal fault", group: "earth", draw: normalFault, parts: { fault_line: "Fault line", fault_scarp: "Fault scarp", upthrown_block: "Upthrown block", downthrown_block: "Downthrown block", rock_layers: "Rock layers" } },
  rift_valley: { name: "Formation of a rift valley", group: "earth", draw: riftValley, parts: { escarpment: "Escarpment", valley_floor: "Valley floor", sunken_block: "Sunken middle block", fault_line: "Fault line" } },
  hand_axe: { name: "Stone Age hand axe", group: "earth", draw: handAxe, parts: { pointed_end: "Pointed end", cutting_edge: "Sharp cutting edge", rounded_base: "Rounded base for holding" } },
  knit_stitch: { name: "Knit stitch", group: "home", draw: knitStitch, parts: {} },
  purl_stitch: { name: "Purl stitch", group: "home", draw: purlStitch, parts: {} },
  aphid: { name: "Aphid", group: "crops", draw: aphid, parts: { antennae: "Feelers (antennae)", legs: "Legs", body: "Soft body" } },
  caterpillar: { name: "Caterpillar", group: "crops", draw: caterpillar, parts: { head: "Head", body_segments: "Body segments", legs: "Legs" } },
  cutworm: { name: "Cutworm", group: "crops", draw: cutworm, parts: { head: "Head", curled_body: "Curled body" } },
});

Object.assign(PICTURES, {
  change_of_state: { name: "Changes of state", group: "physics", draw: changeOfState, parts: { melting: "Melting", freezing: "Freezing", sublimation: "Sublimation", deposition: "Deposition", evaporation: "Evaporation (boiling)", condensation: "Condensation" } },
  candle_jar: { name: "Burning candle under a jar (air in a jar)", group: "setups", draw: candleJar, parts: { gas_jar: "Gas jar", candle: "Candle", flame: "Flame", water_rises: "Water rises", trough: "Trough", water: "Water" } },
  banana_peel: { name: "Banana peel", group: "environment", draw: bananaPeel, parts: {} },
  plastic_bottle: { name: "Plastic bottle", group: "environment", draw: plasticBottle, parts: {} },
  tin_can: { name: "Tin can", group: "environment", draw: tinCan, parts: {} },
  polythene_bag: { name: "Polythene bag", group: "environment", draw: polytheneBag, parts: {} },
  dry_leaves: { name: "Dry leaves", group: "environment", draw: dryLeaves, parts: {} },
  solar_panel: { name: "Solar panel", group: "physics", draw: solarPanel, parts: { sun: "Sun", solar_cells: "Solar cells", stand: "Stand", battery: "Battery" } },
  wind_turbine: { name: "Wind turbine", group: "physics", draw: windTurbine, parts: { blades: "Blades", hub: "Hub", generator_housing: "Generator housing", tower: "Tower" } },
  hydro_dam: { name: "Hydroelectric power from a dam", group: "physics", draw: hydroDam, parts: { reservoir: "Reservoir (dam water)", dam_wall: "Dam wall", pipe: "Pipe", turbine: "Turbine and generator", power_lines: "Power lines", river: "River" } },
  ladder: { name: "Ladder at a safe angle", group: "tools", draw: ladder, parts: { stile: "Stile", rung: "Rung", non_slip_feet: "Non-slip feet", wall: "Wall" } },
  log_section: { name: "Log cut across", group: "tools", draw: logSection, parts: { bark: "Bark", sapwood: "Sapwood", heartwood: "Heartwood", annual_rings: "Annual rings", pith: "Pith", medullary_rays: "Medullary rays" } },
  contour_hill: { name: "Contours of a hill and its cross-section", group: "earth", draw: contourHill, parts: { contour_line: "Contour line", summit: "Summit (hilltop)", contour_value: "Contour value", gentle_slope: "Gentle slope", steep_slope: "Steep slope" } },
  javelin: { name: "Javelin", group: "arts", draw: javelin, parts: { tip: "Metal tip", grip: "Cord grip", shaft: "Shaft", tail: "Tail" } },
  rugby_ball: { name: "Rugby ball", group: "arts", draw: rugbyBall, parts: { panel: "Panel", laces: "Laces", pointed_end: "Pointed end" } },
  basketball: { name: "Basketball", group: "arts", draw: basketball, parts: {} },
  volleyball: { name: "Volleyball", group: "arts", draw: volleyball, parts: {} },
  football_pitch: { name: "Football pitch", group: "arts", draw: footballPitch, parts: { touch_line: "Touch line", goal_line: "Goal line", halfway_line: "Halfway line", centre_circle: "Centre circle", penalty_area: "Penalty area", goal_area: "Goal area", penalty_spot: "Penalty spot", goal: "Goal", corner_arc: "Corner arc" } },
  netball_court: { name: "Netball court", group: "arts", draw: netballCourt, parts: { goal_third: "Goal third", centre_third: "Centre third", centre_circle: "Centre circle", goal_circle: "Goal circle (shooting circle)", goal_post: "Goal post", transverse_line: "Transverse line" } },
  colour_wheel: { name: "Colour wheel", group: "arts", draw: colourWheel, parts: { red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", blue: "Blue", violet: "Violet" } },
  egg_structure: { name: "Parts of an egg", group: "food", draw: eggStructure, parts: { shell: "Shell", shell_membrane: "Shell membrane", air_space: "Air space", albumen: "Albumen (egg white)", yolk: "Yolk", chalaza: "Chalaza", germinal_disc: "Germinal disc" } },
  beehive: { name: "Kenya top-bar beehive", group: "structures", draw: beehive, parts: { roof: "Roof", top_bars: "Top bars", hive_body: "Hive body", entrance: "Entrance", wire_hanger: "Wire hanger", stand: "Stand" } },
  stem_cutting: { name: "Stem cutting", group: "crops", draw: stemCutting, parts: { leaves: "Leaves", node: "Node", internode: "Internode", slanting_cut: "Slanting cut", new_roots: "New roots", rooting_medium: "Rooting medium" } },
});

// A drawing for the young classes (lib/drawnList.js). Its outline is fetched from public/drawn/<id>.json the
// first time a figure uses it (loadDrawn); until then it draws as an empty space of the right size.
const DRAWN = {};
const DRAWN_PAD = 6;
function drawn(id) {
  return () => {
    const [, , w, h] = DRAWN_LIST[id];
    const t = DRAWN[id];
    const svg = t ? `<g transform="translate(${DRAWN_PAD} ${DRAWN_PAD}) scale(${t.s})"><path d="${t.d}" fill="#000" fill-rule="evenodd" stroke="none"/></g>` : "";
    return { w: w + 2 * DRAWN_PAD, h: h + 2 * DRAWN_PAD, svg, parts: {} };
  };
}
// The young-class drawings a figure uses that are not loaded yet.
export function drawnIds(fig) {
  if (!fig || fig.type !== "picture") return [];
  return [fig.id, ...(Array.isArray(fig.items) ? fig.items : []), ...(Array.isArray(fig.groups) ? fig.groups.map((g) => g?.id) : [])].filter((id) => DRAWN_LIST[id] && !DRAWN[id]);
}
// On the server (lib/figurePng.js) the outlines are read from disk and handed in here.
export function addDrawn(id, t) {
  if (DRAWN_LIST[id] && t?.d) DRAWN[id] = t;
}
const loading = {};
export async function loadDrawn(ids) {
  await Promise.all([...new Set(ids)].filter((id) => DRAWN_LIST[id] && !DRAWN[id]).map((id) => {
    loading[id] ||= fetch(`${BASE}/drawn/${id}.json`).then((r) => (r.ok ? r.json() : null)).then((t) => { if (t?.d) DRAWN[id] = t; }).catch(() => {}).finally(() => { delete loading[id]; });
    return loading[id];
  }));
}

// A traced picture (lib/tracedPictures.js): one black outline path, scaled and moved into place.
function traced(id) {
  return () => {
    const t = TRACED[id];
    return { w: t.w, h: t.h, svg: `<g transform="translate(${t.pad} ${t.pad}) scale(${t.s}) translate(${t.tx} ${t.ty})"><path d="${t.d}" fill="#000" fill-rule="evenodd" stroke="none"/></g>`, parts: {} };
  };
}

export const PICTURE_GROUPS = { materials: "Materials: metals, plastics, wood, glass, clay and concrete", business: "Business: banks, shops, money, trade and advertising", society: "People and society: transport, communication, work, culture and citizenship", children: "Children at home and school: family, feelings, reading and writing, health and safety", words: "Words for reading and sounds: ship, crab, queen, jar, tent, grapes…", scenes: "Scenes to talk and write about: market, family meal, classroom, farm, rain", actions: "Actions and positions: open, close, sit, stand, in, on, under", measure: "Comparing: full and empty, heavy and light", money: "Kenyan money (plain coins and notes) and things to buy", safety: "Safe or dangerous: fire, sharp things, medicine, roads, strangers", worship_cre: "Christian worship: Bible, church, prayer, Christmas", worship_ire: "Islamic worship: mosque, Qur'an, prayer", worship_hre: "Hindu worship: temple, greeting, lamp", apparatus: "Lab apparatus", setups: "Lab set-ups", physics: "Physics and simple machines", signs: "Safety and hazard signs", tools: "Workshop tools", drawing: "Technical drawing", farm: "Farm tools", structures: "Farm structures", home: "Home, kitchen and sewing", everyday: "Everyday things: clothes, home, school things, toys, transport, the sky and parts of the body", environment: "Our environment: weather, plants, water, light, flag and road safety", arts: "Music, art and sport", animals: "Animals", food: "Food", people: "People: games, gymnastics, athletics and hygiene", computer: "Computer hardware", weather: "Weather instruments", biology: "Body, plant and cell diagrams", crops: "Crop growing, grafting and pests", music: "Music notes, staffs and keyboard", earth: "Earth, solar system and early tools" };

// Which part keys a picture actually shows for these options (some parts only appear with a flame, liquid…).
export function pictureParts(fig) {
  const p = PICTURES[fig?.id];
  if (!p) return [];
  let drawn;
  try { drawn = p.draw(fig).parts || {}; } catch { return []; }
  return Object.keys(p.parts).filter((k) => drawn[k]).map((k) => ({ key: k, name: p.parts[k] }));
}

// Finds a part key from what the AI or teacher wrote ("air hole", "Air hole", "air_hole").
export function partKey(p, want) {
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

// Things to count (Fredrick, Dec 2026: "the addition or counting questions should be items"): one or more groups of
// the same picture, e.g. {"groups":[{"id":"mango","n":3},{"id":"mango","n":2}],"sign":"+"}, drawn small, five to a
// row, with "+", "-" or nothing between the groups. Up to 20 in a group and 5 groups.
function groupsRow(fig) {
  const groups = fig.groups.filter((g) => PICTURES[g?.id] && Number(g.n) >= 1).slice(0, 5).map((g) => ({ id: g.id, n: Math.min(20, Math.round(Number(g.n))) }));
  if (!groups.length) return null;
  const sign = { "+": "+", "-": "−", "−": "−", "x": "×", "×": "×" }[String(fig.sign || "").trim()] || "";
  const many = groups.length > 1, S = groups.length > 2 ? 32 : 46, G = 6, PER = 5, SIGN = sign ? 40 : 22, pad = many ? 8 : 0, MAXW = 470;
  const boxes = groups.map((g) => ({ ...g, w: Math.min(PER, g.n) * (S + G) - G + 2 * pad, h: Math.ceil(g.n / PER) * (S + G) - G + 2 * pad }));
  // Groups go across, onto a new line when the row would be too wide for a paper column.
  const rows = [[]];
  let used = 0;
  for (const bx of boxes) {
    if (rows.at(-1).length && used + bx.w > MAXW) { rows.push([]); used = 0; }
    rows.at(-1).push(bx);
    used += bx.w + SIGN;
  }
  const lettered = fig.labels === "letters" && many, LAB = lettered ? 26 : 0;
  let s = "", y = 10, W = 0, n = 0;
  for (const row of rows) {
    const H = Math.max(...row.map((bx) => bx.h));
    if (lettered) { let lx = 10; row.forEach((bx, j) => { s += text(lx + bx.w / 2, y + H + 14, String.fromCharCode(65 + n + j), "middle", 'font-size="16" font-weight="bold"'); lx += bx.w + SIGN; }); }
    let x = 10;
    for (const bx of row) {
      const it = PICTURES[bx.id].draw({});
      const k = Math.min(S / it.w, S / it.h);
      for (let i = 0; i < bx.n; i++) {
        const cx = x + pad + (i % PER) * (S + G), cy = y + pad + Math.floor(i / PER) * (S + G);
        s += place(it, cx + (S - it.w * k) / 2, cy + (S - it.h * k) / 2, k).svg;
      }
      if (many) s += `<rect x="${x}" y="${y}" width="${bx.w}" height="${bx.h}" rx="10" fill="none" stroke="#000" stroke-width="1.4"/>`;
      x += bx.w;
      if (++n < boxes.length) { if (sign) s += text(x + SIGN / 2, y + H / 2, sign, "middle", 'font-size="32" font-weight="bold"'); x += SIGN; }
    }
    W = Math.max(W, x);
    y += H + 14 + LAB;
  }
  return wrapSvg(W + 10, y - 4, s);
}

// opts.color: false draws black and white for photocopying; anything else draws in colour.
export function renderPicture(fig, opts = {}) {
  K = opts.color === false ? BW : COLOR;
  if (Array.isArray(fig.groups) && fig.groups.length) return groupsRow(fig);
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
