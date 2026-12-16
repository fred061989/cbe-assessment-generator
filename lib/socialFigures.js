// Social Studies figures drawn from data: a compass rose, a sketch map built from places on a
// 3 by 3 grid (so every direction asked about matches the picture), and an age-sex pyramid.
// Pure functions returning SVG strings; every piece of text is escaped and every number coerced.

const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="13"';
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const n = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const r1 = (v) => Math.round(v * 10) / 10;
const arr = (v) => (Array.isArray(v) ? v : []);
const T = (x, y, s, a = "middle", extra = "") =>
  s === "" || s == null ? "" : `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;
const L = (x1, y1, x2, y2, w = 1.6, extra = "") => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#000" stroke-width="${w}" ${extra}/>`;
const wrap = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
const LETTERS = "ABCDEFGH";

// ---------- compass rose ----------
// {"type":"compass_rose","points":8,"hide":["E","SW"]}: hidden directions get the letters A, B… in that order.
const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
function roseAt(cx, cy, R, eight, hide = []) {
  let b = "";
  const tip = (i, r) => { const a = (i * 45 * Math.PI) / 180; return [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; };
  const list = eight ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6];
  for (const i of list) {
    const main = i % 2 === 0, r = main ? R : R * 0.62, w = main ? R * 0.14 : R * 0.1;
    const [x, y] = tip(i, r), [lx, ly] = tip(i - 2, w), [rx, ry] = tip(i + 2, w);
    // Each point is two halves, one black and one white, so it reads clearly when photocopied.
    b += `<path d="M${r1(x)} ${r1(y)} L${r1(lx)} ${r1(ly)} L${r1(cx)} ${r1(cy)} Z" fill="#000" stroke="#000" stroke-width="1.2"/>`;
    b += `<path d="M${r1(x)} ${r1(y)} L${r1(rx)} ${r1(ry)} L${r1(cx)} ${r1(cy)} Z" fill="#fff" stroke="#000" stroke-width="1.2"/>`;
  }
  b += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.06 + 1)}" fill="#fff" stroke="#000" stroke-width="1.2"/>`;
  for (const i of list) {
    const d = DIRS[i], k = hide.indexOf(d), [x, y] = tip(i, (i % 2 === 0 ? R : R * 0.62) + 16);
    b += T(x, y, k >= 0 ? LETTERS[k] : d, "middle", `font-weight="bold" font-size="${i % 2 === 0 ? 17 : 13}"`);
  }
  return b;
}
function compassRose(f) {
  const eight = n(f.points, 4) === 8;
  const hide = arr(f.hide).map((h) => String(h).trim().toUpperCase()).filter((h) => DIRS.includes(h) && (eight || DIRS.indexOf(h) % 2 === 0)).slice(0, 8);
  const R = 90, S = 2 * R + 70;
  return wrap(S, S, roseAt(S / 2, S / 2, R, eight, hide));
}

// ---------- sketch map ----------
// Places sit in the cells of a 3 by 3 grid named by direction, so "north-west of the market"
// in a question is exactly where the picture puts it. A road, river, railway or footpath runs
// straight across the middle, either north to south or west to east.
const CELLS = { NW: [0, 0], N: [1, 0], NE: [2, 0], W: [0, 1], C: [1, 1], E: [2, 1], SW: [0, 2], S: [1, 2], SE: [2, 2] };
const SYMBOLS = {
  school: "School", church: "Church", mosque: "Mosque", market: "Market", hospital: "Hospital", house: "Homestead",
  shop: "Shop", police: "Police station", forest: "Forest", hill: "Hill", well: "Borehole", factory: "Factory",
};
const LINES = { road: "Road", river: "River", railway: "Railway", footpath: "Footpath" };
function symbol(kind, x, y) {
  const box = (w = 18, h = 14) => `<rect x="${r1(x - w / 2)}" y="${r1(y - h / 2)}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
  switch (kind) {
    case "school": return box() + L(x + 9, y - 7, x + 9, y - 22, 1.4) + `<path d="M${r1(x + 9)} ${r1(y - 22)} L${r1(x + 21)} ${r1(y - 18)} L${r1(x + 9)} ${r1(y - 14)} Z" fill="#000"/>`;
    case "church": return L(x, y - 12, x, y + 12, 3) + L(x - 8, y - 4, x + 8, y - 4, 3);
    case "mosque": return `<circle cx="${r1(x - 2)}" cy="${r1(y)}" r="10" fill="#000"/><circle cx="${r1(x + 3)}" cy="${r1(y - 2)}" r="8.5" fill="#fff"/>`;
    case "market": return box(20, 16) + T(x, y + 1, "M", "middle", 'font-weight="bold" font-size="12"');
    case "hospital": return box(20, 16) + T(x, y + 1, "H", "middle", 'font-weight="bold" font-size="12"');
    case "police": return box(20, 16) + T(x, y + 1, "P", "middle", 'font-weight="bold" font-size="12"');
    case "shop": return box(20, 16) + T(x, y + 1, "S", "middle", 'font-weight="bold" font-size="12"');
    case "house": return `<rect x="${r1(x - 7)}" y="${r1(y - 7)}" width="14" height="14" fill="#000"/>`;
    case "well": return `<circle cx="${r1(x)}" cy="${r1(y)}" r="8" fill="#fff" stroke="#000" stroke-width="1.8"/><circle cx="${r1(x)}" cy="${r1(y)}" r="2.6" fill="#000"/>`;
    case "factory": return `<path d="M${r1(x - 12)} ${r1(y + 8)} L${r1(x - 12)} ${r1(y - 2)} L${r1(x - 4)} ${r1(y - 8)} L${r1(x - 4)} ${r1(y - 2)} L${r1(x + 4)} ${r1(y - 8)} L${r1(x + 4)} ${r1(y - 2)} L${r1(x + 12)} ${r1(y - 8)} L${r1(x + 12)} ${r1(y + 8)} Z" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
    case "forest": return [[-12, 4], [0, -6], [12, 4], [-6, 12], [6, 12]].map(([dx, dy]) => `<circle cx="${r1(x + dx)}" cy="${r1(y + dy - 4)}" r="5.5" fill="#fff" stroke="#000" stroke-width="1.4"/>` + L(x + dx, y + dy + 1.5, x + dx, y + dy + 5, 1.4)).join("");
    case "hill": return `<path d="M${r1(x - 18)} ${r1(y + 8)} L${r1(x - 6)} ${r1(y - 8)} L${r1(x + 2)} ${r1(y + 2)} L${r1(x + 8)} ${r1(y - 4)} L${r1(x + 18)} ${r1(y + 8)}" fill="none" stroke="#000" stroke-width="2"/>`;
  }
  return "";
}
function lineSample(kind, x1, y, x2) {
  if (kind === "road") return L(x1, y - 3, x2, y - 3, 1.6) + L(x1, y + 3, x2, y + 3, 1.6);
  if (kind === "footpath") return L(x1, y, x2, y, 1.6, 'stroke-dasharray="5 4"');
  if (kind === "railway") { let s = L(x1, y, x2, y, 2); for (let x = x1 + 3; x < x2; x += 7) s += L(x, y - 4, x, y + 4, 1.2); return s; }
  let d = `M${r1(x1)} ${r1(y)}`;
  for (let x = x1; x < x2; x += 10) d += ` Q${r1(x + 2.5)} ${r1(y - 4)} ${r1(x + 5)} ${r1(y)} T${r1(Math.min(x + 10, x2))} ${r1(y)}`;
  return `<path d="${d}" fill="none" stroke="#000" stroke-width="2"/>`;
}
function mapLine(kind, dir, X, Y, W, H) {
  // dir "N-S": a vertical line through the middle; "W-E": a horizontal one.
  if (dir === "W-E") return lineSample(kind, X, Y + H / 2, X + W);
  const cx = X + W / 2;
  if (kind === "road") return L(cx - 3, Y, cx - 3, Y + H, 1.6) + L(cx + 3, Y, cx + 3, Y + H, 1.6);
  if (kind === "footpath") return L(cx, Y, cx, Y + H, 1.6, 'stroke-dasharray="5 4"');
  if (kind === "railway") { let s = L(cx, Y, cx, Y + H, 2); for (let y = Y + 3; y < Y + H; y += 7) s += L(cx - 4, y, cx + 4, y, 1.2); return s; }
  let d = `M${r1(cx)} ${r1(Y)}`;
  for (let y = Y; y < Y + H; y += 10) d += ` Q${r1(cx - 4)} ${r1(y + 2.5)} ${r1(cx)} ${r1(y + 5)} T${r1(cx)} ${r1(Math.min(y + 10, Y + H))}`;
  return `<path d="${d}" fill="none" stroke="#000" stroke-width="2"/>`;
}
const northArrow = (x, y) => `<path d="M${r1(x)} ${r1(y - 22)} L${r1(x - 8)} ${r1(y + 10)} L${r1(x)} ${r1(y + 4)} Z" fill="#000" stroke="#000" stroke-width="1.2"/><path d="M${r1(x)} ${r1(y - 22)} L${r1(x + 8)} ${r1(y + 10)} L${r1(x)} ${r1(y + 4)} Z" fill="#fff" stroke="#000" stroke-width="1.2"/>` + T(x, y - 32, "N", "middle", 'font-weight="bold" font-size="15"');

// {"type":"sketch_map","title":"Sketch map of Kamau's village","places":[{"kind":"school","at":"NW"},…],
//  "lines":[{"kind":"river","dir":"W-E"}],"scale":"1 cm represents 1 km","letters":["title","key","scale"]}
function sketchMap(f) {
  const lines = [];
  for (const l of arr(f.lines).slice(0, 2)) {
    const kind = String(l?.kind || "").toLowerCase(), dir = String(l?.dir || "").toUpperCase().replace(/\s/g, "");
    if (!LINES[kind] || !["N-S", "W-E"].includes(dir) || lines.some((x) => x.dir === dir)) return null;
    lines.push({ kind, dir });
  }
  const places = [];
  for (const p of arr(f.places).slice(0, 9)) {
    const kind = String(p?.kind || "").toLowerCase(), at = String(p?.at || "").toUpperCase().replace(/[\s-]/g, "");
    // Two things in one cell would leave the direction between them unclear.
    if (!SYMBOLS[kind] || !CELLS[at] || places.some((q) => q.at === at)) return null;
    places.push({ kind, at, label: p?.label ? String(p.label).slice(0, 2) : "" });
  }
  if (!places.length) return null;
  const names = !!f.names, letters = arr(f.letters).map((x) => String(x).toLowerCase()).filter((x) => ["title", "key", "compass", "scale", "frame"].includes(x)).slice(0, 5);
  const X = 24, Y = 48, W = 372, H = 276, cw = W / 3, ch = H / 3;
  const KX = X + W + 20, KW = 170;
  const used = [...new Set(places.map((p) => p.kind))];
  const keyRows = [...lines.map((l) => ["line", l.kind]), ...used.map((k) => ["sym", k])];
  const keyH = 30 + keyRows.length * 30;
  const TW = KX + KW + 16, TH = Math.max(Y + H + 56, 130 + keyH + 20);
  let b = "";
  // Frame: a double border round the whole map.
  b += `<rect x="6" y="6" width="${r1(TW - 12)}" height="${r1(TH - 12)}" fill="none" stroke="#000" stroke-width="2.4"/><rect x="11" y="11" width="${r1(TW - 22)}" height="${r1(TH - 22)}" fill="none" stroke="#000" stroke-width="1"/>`;
  b += T(TW / 2, 30, String(f.title || "Sketch map").slice(0, 60).toUpperCase(), "middle", 'font-weight="bold" font-size="14" text-decoration="underline"');
  b += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
  for (const l of lines) b += mapLine(l.kind, l.dir, X, Y, W, H);
  const ns = lines.some((l) => l.dir === "N-S"), we = lines.some((l) => l.dir === "W-E");
  if (ns && we) b += `<rect x="${r1(X + W / 2 - 12)}" y="${r1(Y + H / 2 - 9)}" width="24" height="18" fill="none" stroke="#000" stroke-width="1.2"/>`;
  for (const p of places) {
    const [i, j] = CELLS[p.at];
    // A place in the same column or row as a line sits beside it, still inside its own cell.
    const x = X + cw * i + cw / 2 + (ns && i === 1 ? 36 : 0), y = Y + ch * j + ch / 2 + (we && j === 1 ? -26 : 0);
    b += symbol(p.kind, x, y);
    if (names) b += T(x, we && j === 1 ? y - 24 : y + 24, SYMBOLS[p.kind], "middle", 'font-size="11"');
    if (p.label) b += T(x - 22, y - 14, p.label, "middle", 'font-weight="bold" font-size="14"');
  }
  // Compass and key to the right of the map; the scale under it.
  b += northArrow(KX + KW / 2, 96);
  const ky = 130;
  b += `<rect x="${KX}" y="${ky}" width="${KW}" height="${keyH}" fill="#fff" stroke="#000" stroke-width="1.4"/>` + T(KX + KW / 2, ky + 15, "KEY", "middle", 'font-weight="bold"');
  keyRows.forEach(([t, k], i) => {
    const y = ky + 42 + i * 30;
    b += t === "line" ? lineSample(k, KX + 10, y, KX + 46) : symbol(k, KX + 28, y);
    b += T(KX + 58, y, t === "line" ? LINES[k] : SYMBOLS[k], "start", 'font-size="12"');
  });
  const sy = Y + H + 26;
  b += L(X, sy, X + 120, sy, 2) + [0, 40, 80, 120].map((d) => L(X + d, sy - 5, X + d, sy + 5, 1.6)).join("") + [0, 1, 2, 3].map((k) => T(X + k * 40, sy - 13, k, "middle", 'font-size="11"')).join("") + T(X + 128, sy - 13, "km", "start", 'font-size="11"');
  if (f.scale) b += T(X + 160, sy, String(f.scale).slice(0, 40), "start", 'font-size="12"');
  // Letters on the elements, for "Name the parts of the map marked A, B, C".
  const titleText = String(f.title || "Sketch map").slice(0, 60);
  const at = { title: [TW / 2 - titleText.length * 4.6 - 18, 30], key: [KX - 10, ky + 14], compass: [KX + KW / 2 - 30, 80], scale: [X - 10, sy], frame: [TW - 22, TH - 22] };
  letters.forEach((e, k) => { const [x, y] = at[e]; b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="10" fill="#fff" stroke="#000" stroke-width="1.4"/>` + T(x, y + 1, LETTERS[k], "middle", 'font-weight="bold" font-size="13"'); });
  return wrap(TW, TH, b);
}

// ---------- age-sex pyramid ----------
// {"type":"pyramid","title":"…","groups":["0-4","5-9",…],"male":[8.1,7.5,…],"female":[7.9,7.4,…]} (percent, youngest first).
function pyramid(f) {
  const groups = arr(f.groups).slice(0, 18).map((g) => String(g).slice(0, 8));
  const male = arr(f.male).map((v) => n(v, NaN)), female = arr(f.female).map((v) => n(v, NaN));
  if (groups.length < 3 || male.length !== groups.length || female.length !== groups.length || [...male, ...female].some((v) => !(v >= 0) || v > 100)) return null;
  const max = Math.max(...male, ...female);
  const step = max <= 4 ? 1 : max <= 10 ? 2 : max <= 20 ? 5 : 10, top = Math.ceil(max / step) * step || step;
  const bw = 200, mid = 60, rowH = Math.min(22, Math.max(14, 300 / groups.length)), title = f.title ? 30 : 6;
  const X0 = 20, cx = X0 + bw + mid / 2, H = title + 24 + rowH * groups.length + 46, W = 2 * bw + mid + 40;
  let b = T(W / 2, 18, String(f.title || "").slice(0, 70), "middle", 'font-weight="bold" font-size="14"');
  b += T(X0 + bw / 2, title + 10, "Male", "middle", 'font-weight="bold"') + T(cx + mid / 2 + bw / 2, title + 10, "Female", "middle", 'font-weight="bold"');
  const y0 = title + 24, yEnd = y0 + rowH * groups.length;
  groups.forEach((g, i) => {
    // The youngest group is at the bottom.
    const y = yEnd - (i + 1) * rowH, mw = (male[i] / top) * bw, fw = (female[i] / top) * bw;
    b += `<rect x="${r1(cx - mid / 2 - mw)}" y="${r1(y + 1)}" width="${r1(mw)}" height="${r1(rowH - 2)}" fill="#a6a6a6" stroke="#000" stroke-width="1"/>`;
    b += `<rect x="${r1(cx + mid / 2)}" y="${r1(y + 1)}" width="${r1(fw)}" height="${r1(rowH - 2)}" fill="#fff" stroke="#000" stroke-width="1"/>`;
    b += T(cx, y + rowH / 2, g, "middle", 'font-size="11"');
  });
  b += L(cx - mid / 2, y0, cx - mid / 2, yEnd, 1.4) + L(cx + mid / 2, y0, cx + mid / 2, yEnd, 1.4);
  b += L(cx - mid / 2 - bw, yEnd, cx - mid / 2, yEnd, 1.4) + L(cx + mid / 2, yEnd, cx + mid / 2 + bw, yEnd, 1.4);
  for (let v = 0; v <= top + 1e-9; v += step) {
    const d = (v / top) * bw;
    for (const x of [cx - mid / 2 - d, cx + mid / 2 + d]) b += L(x, yEnd, x, yEnd + 5, 1.2) + T(x, yEnd + 14, Math.round(v * 10) / 10, "middle", 'font-size="11"');
  }
  b += T(W / 2, yEnd + 34, String(f.unit || "Percentage of the population (%)").slice(0, 50), "middle", 'font-size="12"');
  b += T(cx, y0 - 4, "Age", "middle", 'font-size="11" font-weight="bold"');
  return wrap(W, H, b);
}

export const SOCIAL_RENDERERS = { compass_rose: compassRose, sketch_map: sketchMap, pyramid };
export const SKETCH_SYMBOLS = Object.keys(SYMBOLS);
