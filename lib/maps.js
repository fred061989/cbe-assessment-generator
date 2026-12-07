// Outline maps of Kenya and Africa for Social Studies, drawn from simplified Natural Earth data
// (public domain). The AI marks places with letters by latitude and longitude, so it can ask
// "Name the lake marked B" or "Which ancient kingdom grew at the place marked A?".
//   {type:"map", region:"africa", points:[{lat:-20.3, lon:30.9, label:"A"}], grid:true, shade:["Egypt"], tropics:true}
//   {type:"map", region:"kenya", points:[{lat:-0.15, lon:37.3, label:"P", symbol:"triangle"}], rivers:true, countryNames:true}
// Pure functions returning SVG text, in colour or in black and white.

import { MAP_DATA } from "./mapData.js";

export const MAP_REGIONS = ["kenya", "africa"];
const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="12"';
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (v) => Math.round(v * 10) / 10;
const num = (v, d) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Number(v) : d);
const halo = 'stroke="#fff" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round"';
const T = (x, y, s, a = "middle", extra = "") => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;

const PALETTE = {
  color: { sea: "#e4f3fd", land: "#f6efdc", focus: "#f1dfb0", other: "#e9e9e9", water: "#9fcbea", river: "#2f7fc1", shade: "#c0392b" },
  bw: { sea: "#e6e6e6", land: "#fff", focus: "#fff", other: "#f7f7f7", water: "#d6d6d6", river: "#000", shade: "#000" },
};
// Grid lines (degrees), map width and the place for the ocean names, per region.
const SETUP = {
  africa: { width: 340, step: 10, tropics: true, oceans: [["ATLANTIC OCEAN", -16, -1], ["INDIAN OCEAN", -31, 39], ["Mediterranean Sea", 34.4, 18]] },
  kenya: { width: 330, step: 2, tropics: false, oceans: [["INDIAN OCEAN", -3.9, 41.4]] },
};

function pathOf(flat, P) {
  let d = "";
  for (let i = 0; i < flat.length; i += 2) {
    const [x, y] = P(flat[i] / 100, flat[i + 1] / 100);
    d += (i ? "L" : "M") + r1(x) + " " + r1(y);
  }
  return d;
}
// Middle of a country's largest outline, for writing its name.
function middle(rings) {
  const big = rings.reduce((a, b) => (b.length > a.length ? b : a), []);
  let x = 0, y = 0;
  for (let i = 0; i < big.length; i += 2) { x += big[i]; y += big[i + 1]; }
  const n = big.length / 2 || 1;
  return [x / n / 100, y / n / 100];
}
const degLabel = (v, pos, neg) => (v === 0 ? "0°" : `${Math.abs(v)}°${v > 0 ? pos : neg}`);

export function renderMap(fig, opts = {}) {
  const region = MAP_REGIONS.includes(fig.region) ? fig.region : "africa";
  const D = MAP_DATA[region], S = SETUP[region], K = opts.color === false ? PALETTE.bw : PALETTE.color;
  const [lon0, lat0, lon1, lat1] = D.box;
  const ML = 40, MT = 12, MB = 26, MR = 14;
  const s = S.width / (lon1 - lon0), W = S.width, H = (lat1 - lat0) * s;
  const P = (lon, lat) => [(lon - lon0) * s, (lat1 - lat) * s];
  const on = (k, d = true) => (fig[k] === undefined ? d : Boolean(fig[k]));
  const shade = new Set((Array.isArray(fig.shade) ? fig.shade : []).map((n) => String(n).toLowerCase()));
  const pid = "mh" + Math.abs([...JSON.stringify(fig)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);

  let inner = `<rect width="${r1(W)}" height="${r1(H)}" fill="${K.sea}"/>`;
  inner += `<defs><pattern id="${pid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${K.shade}" stroke-width="1.6"/></pattern></defs>`;
  const focus = region === "kenya" ? "Kenya" : null;
  // Country borders can be left out of Africa ("borders": false), leaving only the coast.
  const borders = region === "kenya" || on("borders");
  for (const c of D.countries) {
    const d = c.r.map((r) => pathOf(r, P) + "Z").join("");
    const fill = c.n === focus ? K.focus : region === "africa" && !c.af ? K.other : K.land;
    const edge = !c.af && region === "africa" ? 'stroke="#888" stroke-width="0.4"' : borders ? 'stroke="#000" stroke-width="0.7"' : 'stroke="none"';
    inner += `<path d="${d}" fill="${fill}" ${edge} stroke-linejoin="round"/>`;
    if (shade.has(c.n.toLowerCase()) || (c.a || []).some((a) => shade.has(a))) inner += `<path d="${d}" fill="url(#${pid})" stroke="none"/>`;
  }
  if (region === "africa") inner += `<path d="${D.outline.map((r) => pathOf(r, P) + "Z").join("")}" fill="none" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/>`;
  if (focus) for (const c of D.countries.filter((c) => c.n === focus)) inner += `<path d="${c.r.map((r) => pathOf(r, P) + "Z").join("")}" fill="none" stroke="#000" stroke-width="2"/>`;
  if (on("rivers")) for (const r of D.rivers) for (const l of r.r) inner += `<path d="${pathOf(l, P)}" fill="none" stroke="${K.river}" stroke-width="${region === "kenya" ? 1.6 : 1.1}" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (on("lakes")) for (const l of D.lakes) inner += `<path d="${l.r.map((r) => pathOf(r, P) + "Z").join("")}" fill="${K.water}" stroke="#000" stroke-width="0.6"/>`;

  // Latitude and longitude lines.
  let grid = "", labels = "";
  if (on("grid")) {
    for (let v = Math.ceil(lat0 / S.step) * S.step; v <= lat1; v += S.step) {
      const y = P(0, v)[1];
      if (v !== 0 || !on("equator")) grid += `<line x1="0" y1="${r1(y)}" x2="${r1(W)}" y2="${r1(y)}" stroke="#555" stroke-width="0.5" stroke-dasharray="2 3"/>`;
      labels += T(ML - 4, MT + y, degLabel(v, "N", "S"), "end", 'font-size="10"');
    }
    for (let v = Math.ceil(lon0 / S.step) * S.step; v <= lon1; v += S.step) {
      const x = P(v, 0)[0];
      grid += `<line x1="${r1(x)}" y1="0" x2="${r1(x)}" y2="${r1(H)}" stroke="#555" stroke-width="0.5" stroke-dasharray="2 3"/>`;
      labels += T(ML + x, MT + H + 11, degLabel(v, "E", "W"), "middle", 'font-size="10"');
    }
  }
  if (on("equator") && lat0 < 0 && lat1 > 0) {
    const y = P(0, 0)[1];
    grid += `<line x1="0" y1="${r1(y)}" x2="${r1(W)}" y2="${r1(y)}" stroke="#000" stroke-width="1" stroke-dasharray="8 4"/>` + (region === "kenya" ? T(W - 6, y - 7, "Equator", "end", `font-size="10" font-style="italic" ${halo}`) : T(4, y - 7, "Equator", "start", `font-size="10" font-style="italic" ${halo}`));
  }
  if (region === "africa" && on("tropics", false))
    for (const [lat, name] of [[23.44, "Tropic of Cancer"], [-23.44, "Tropic of Capricorn"]]) {
      const y = P(0, lat)[1];
      grid += `<line x1="0" y1="${r1(y)}" x2="${r1(W)}" y2="${r1(y)}" stroke="#000" stroke-width="0.8" stroke-dasharray="4 4"/>` + T(4, y - 7, name, "start", `font-size="10" font-style="italic" ${halo}`);
    }
  inner += grid;
  if (on("oceans")) for (const [name, lat, lon] of S.oceans) { const [x, y] = P(lon, lat); inner += T(x, y, name, "middle", `font-size="11" font-style="italic" letter-spacing="1" ${halo}`); }
  if (region === "kenya" && on("countryNames"))
    for (const c of D.countries) {
      const [lon, lat] = c.n === "Kenya" ? [38.2, 0.9] : c.n === "Ethiopia" ? [39.5, 5.2] : c.n === "Somalia" ? [42.0, 2.6] : c.n === "Tanzania" ? [36.2, -4.6] : c.n === "Uganda" ? [33.75, 2.2] : c.n === "South Sudan" ? [34.4, 5.35] : middle(c.r);
      const [x, y] = P(lon, lat);
      inner += T(x, y, c.n === "Kenya" ? "KENYA" : c.n.toUpperCase(), "middle", `font-size="${c.n === "Kenya" ? 14 : 10}" font-weight="bold" ${halo}`);
    }

  // Places marked by the question: a dot (town or site), a triangle (mountain) or a square.
  const pts = (Array.isArray(fig.points) ? fig.points : []).slice(0, 12);
  for (const p of pts) {
    const lat = num(p.lat, NaN), lon = num(p.lon, NaN);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < lat0 || lat > lat1 || lon < lon0 || lon > lon1) continue;
    const [x, y] = P(lon, lat);
    const sym = p.symbol === "triangle" ? `<path d="M${r1(x)} ${r1(y - 6)} L${r1(x + 5.5)} ${r1(y + 4)} L${r1(x - 5.5)} ${r1(y + 4)} Z" fill="#000"/>`
      : p.symbol === "square" ? `<rect x="${r1(x - 4)}" y="${r1(y - 4)}" width="8" height="8" fill="#000"/>`
      : `<circle cx="${r1(x)}" cy="${r1(y)}" r="3.6" fill="#000" stroke="#fff" stroke-width="1"/>`;
    const text = String(p.label ?? "").slice(0, 24);
    const left = x > W - 40;
    inner += sym + (text ? T(left ? x - 8 : x + 8, y - 7, text, left ? "end" : "start", `font-size="14" font-weight="bold" ${halo}`) : "");
  }
  // North arrow.
  const nx = W - 22, ny = 16;
  inner += `<path d="M${nx} ${ny - 10} L${nx + 6} ${ny + 8} L${nx} ${ny + 4} L${nx - 6} ${ny + 8} Z" fill="#000"/>` + T(nx, ny + 18, "N", "middle", `font-size="11" font-weight="bold" ${halo}`);
  // A scale line where the map is true enough (Kenya sits on the equator).
  if (region === "kenya" && on("scale")) {
    const px = (200 / 111.32) * s, x0 = W - px - 16, y0 = H - 16;
    inner += `<rect x="${r1(x0 - 6)}" y="${r1(y0 - 16)}" width="${r1(px + 18)}" height="26" fill="#fff" fill-opacity="0.85"/>`;
    inner += `<path d="M${r1(x0)} ${y0 - 4} L${r1(x0)} ${y0} L${r1(x0 + px)} ${y0} L${r1(x0 + px)} ${y0 - 4} M${r1(x0 + px / 2)} ${y0} L${r1(x0 + px / 2)} ${y0 - 4}" fill="none" stroke="#000" stroke-width="1.2"/>`;
    inner += T(x0, y0 - 10, "0", "middle", 'font-size="9"') + T(x0 + px / 2, y0 - 10, "100", "middle", 'font-size="9"') + T(x0 + px, y0 - 10, "200 km", "middle", 'font-size="9"');
  }
  const Wt = ML + W + MR, Ht = MT + H + MB;
  const body = `<svg x="${ML}" y="${MT}" width="${r1(W)}" height="${r1(H)}" viewBox="0 0 ${r1(W)} ${r1(H)}">${inner}</svg>` +
    `<rect x="${ML}" y="${MT}" width="${r1(W)}" height="${r1(H)}" fill="none" stroke="#000" stroke-width="1.2"/>` + labels;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(Wt)} ${Math.ceil(Ht)}" width="${Math.ceil(Wt)}" height="${Math.ceil(Ht)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
}

export const MAP_RENDERERS = { map: renderMap };
