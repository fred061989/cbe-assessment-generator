// Science diagrams drawn from data, for outcomes in the Grade 9 Integrated Science design:
//   atom        electron arrangement (dot or cross) of elements 1 to 20      {type:"atom", element:"Na", style:"dots", nucleus:"particles"}
//   ray_diagram rays and images for concave and convex mirrors               {type:"ray_diagram", mirror:"concave", object:"between_c_and_f"}
//   wave        transverse or longitudinal wave with its parts               {type:"wave", kind:"transverse", labels:"names"}
//   food_web    food chains and food webs from "eaten by" links              {type:"food_web", links:[["Grass","Zebra"],["Zebra","Lion"]]}
// Pure functions returning SVG text; opts.color: false draws black and white.

const FONT = 'font-family="Arial, Helvetica, sans-serif" font-size="13"';
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r1 = (v) => Math.round(v * 10) / 10;
const wrap = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
const T = (x, y, s, a = "middle", extra = "") => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" dominant-baseline="middle" ${extra}>${esc(s)}</text>`;
const L = (x1, y1, x2, y2, c = "#000", w = 1.6, extra = "") =>
  `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const head = (x, y, ux, uy, c = "#000", s = 8) =>
  `<path d="M${r1(x)} ${r1(y)} L${r1(x - ux * s - uy * s * 0.5)} ${r1(y - uy * s + ux * s * 0.5)} L${r1(x - ux * s + uy * s * 0.5)} ${r1(y - uy * s - ux * s * 0.5)} Z" fill="${c}"/>`;
const arrowLine = (x1, y1, x2, y2, c = "#000", w = 1.6, extra = "") => {
  const m = Math.hypot(x2 - x1, y2 - y1) || 1;
  return L(x1, y1, x2, y2, c, w, extra) + head(x2, y2, (x2 - x1) / m, (y2 - y1) / m, c);
};
const both = (x1, y1, x2, y2) => {
  const m = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / m, uy = (y2 - y1) / m;
  return L(x1, y1, x2, y2, "#000", 1.2) + head(x2, y2, ux, uy, "#000", 7) + head(x1, y1, -ux, -uy, "#000", 7);
};

// ---------- atom ----------
export const ELEMENTS = [
  ["H", "Hydrogen", 1], ["He", "Helium", 4], ["Li", "Lithium", 7], ["Be", "Beryllium", 9], ["B", "Boron", 11],
  ["C", "Carbon", 12], ["N", "Nitrogen", 14], ["O", "Oxygen", 16], ["F", "Fluorine", 19], ["Ne", "Neon", 20],
  ["Na", "Sodium", 23], ["Mg", "Magnesium", 24], ["Al", "Aluminium", 27], ["Si", "Silicon", 28], ["P", "Phosphorus", 31],
  ["S", "Sulphur", 32], ["Cl", "Chlorine", 35], ["Ar", "Argon", 40], ["K", "Potassium", 39], ["Ca", "Calcium", 40],
];
function elementOf(e) {
  const n = Number(e);
  if (Number.isInteger(n) && n >= 1 && n <= 20) return n;
  const s = String(e ?? "").trim().toLowerCase();
  const i = ELEMENTS.findIndex(([sym, name]) => sym.toLowerCase() === s || name.toLowerCase() === s || (s === "sulfur" && sym === "S") || (s === "aluminum" && sym === "Al"));
  return i >= 0 ? i + 1 : null;
}
export function shellsOf(electrons) {
  const out = [];
  let left = electrons;
  for (const cap of [2, 8, 8, 2]) { if (left <= 0) break; out.push(Math.min(cap, left)); left -= cap; }
  return out;
}

function atom(f, o) {
  const Z = elementOf(f.element ?? f.atomicNumber);
  if (!Z) return null;
  const [sym, , mass] = ELEMENTS[Z - 1];
  const charge = Math.max(-3, Math.min(3, Math.round(Number(f.charge) || 0)));
  const shells = shellsOf(Z - charge);
  const R = [44, 70, 96, 122].slice(0, shells.length), big = R.at(-1);
  const cx = big + 30, cy = big + 30, W = 2 * cx, H = 2 * cy + (charge ? 0 : 0);
  const col = o.color === false ? "#000" : "#1f5fbf";
  let s = R.map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#000" stroke-width="1.2"/>`).join("");
  s += `<circle cx="${cx}" cy="${cy}" r="24" fill="${o.color === false ? "#fff" : "#fde2e0"}" stroke="#000" stroke-width="1.6"/>`;
  const nuc = f.label ? [String(f.label).slice(0, 3)] : f.nucleus === "symbol" ? [sym] : f.nucleus === "blank" ? [] : [`${Z}p`, `${mass - Z}n`];
  if (nuc.length === 1) s += T(cx, cy + 1, nuc[0], "middle", 'font-weight="bold" font-size="15"');
  if (nuc.length === 2) s += T(cx, cy - 7, nuc[0], "middle", 'font-size="11"') + T(cx, cy + 8, nuc[1], "middle", 'font-size="11"');
  const cross = f.style === "crosses";
  shells.forEach((n, i) => {
    const r = R[i];
    // Electrons sit in pairs at the top, right, bottom and left, as in school dot-and-cross diagrams.
    const spots = [];
    for (let k = 0; k < n; k++) {
      const base = [-90, 0, 90, 180][k % 4], off = n <= 2 && i === 0 ? 0 : k >= 4 ? 9 : n > 4 ? -9 : 0;
      spots.push(((n <= 2 && i === 0 ? [-90, 90][k] : base + off) * Math.PI) / 180);
    }
    for (const a of spots) {
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      s += cross ? L(x - 4.5, y - 4.5, x + 4.5, y + 4.5, col, 2) + L(x - 4.5, y + 4.5, x + 4.5, y - 4.5, col, 2) : `<circle cx="${r1(x)}" cy="${r1(y)}" r="4.6" fill="${col}"/>`;
    }
  });
  if (charge) s = `<path d="M10 10 L10 ${H - 10} M10 10 L18 10 M10 ${H - 10} L18 ${H - 10} M${W - 10} 10 L${W - 10} ${H - 10} M${W - 10} 10 L${W - 18} 10 M${W - 10} ${H - 10} L${W - 18} ${H - 10}" stroke="#000" stroke-width="1.6" fill="none"/>` + s
    + T(W - 2, 12, `${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "+" : "−"}`, "start", 'font-weight="bold" font-size="15"');
  return wrap(W + (charge ? 26 : 0), H, s);
}

// ---------- ray diagram ----------
const POSITIONS = { beyond_c: 2.6, at_c: 2, between_c_and_f: 1.5, at_f: 1, between_f_and_p: 0.5 };
function rayDiagram(f, o) {
  const convex = f.mirror === "convex";
  const fl = 70, X0 = 420, Y0 = 150, h = 40;
  const u = (POSITIONS[f.object] ?? 2.6) * fl;
  const F = convex ? -fl : fl;
  const xo = X0 - u, top = Y0 - h;
  const ray = o.color === false ? "#000" : "#d7263d", objC = o.color === false ? "#000" : "#1f5fbf", imgC = o.color === false ? "#000" : "#127a4a";
  const showRays = f.rays !== false, showImage = f.image !== false;
  let s = L(20, Y0, 590, Y0, "#000", 1);
  // mirror: reflecting side faces the object; hatching on the back
  s += convex ? `<path d="M${X0 + 14} ${Y0 - 110} Q${X0 - 14} ${Y0} ${X0 + 14} ${Y0 + 110}" fill="none" stroke="#000" stroke-width="2.4"/>`
    : `<path d="M${X0 - 14} ${Y0 - 110} Q${X0 + 14} ${Y0} ${X0 - 14} ${Y0 + 110}" fill="none" stroke="#000" stroke-width="2.4"/>`;
  for (let y = Y0 - 100; y <= Y0 + 100; y += 14) { const t = (y - (Y0 - 110)) / 220, mx = convex ? X0 + 14 - 28 * 2 * t * (1 - t) : X0 - 14 + 28 * 2 * t * (1 - t); s += L(mx + 2, y, mx + 10, y - 6, "#000", 0.9); }
  const mark = (x, t) => L(x, Y0 - 4, x, Y0 + 4, "#000", 1.4) + T(x, Y0 + 18, t, "middle", 'font-weight="bold" font-size="15"');
  s += mark(X0 + (convex ? fl : -fl), "F") + mark(X0 + (convex ? 2 * fl : -2 * fl), "C") + T(X0 + (convex ? -10 : 10), Y0 + 18, "P", "middle", 'font-weight="bold" font-size="15"');
  s += arrowLine(xo, Y0, xo, top, objC, 2.4) + T(xo, top - 14, "Object", "middle", `font-size="14" fill="${objC}"`);
  const atF = !convex && Math.abs(u - fl) < 1;
  const v = atF ? Infinity : (u * F) / (u - F), m = atF ? 0 : -v / u;
  const xi = X0 - v, yi = Y0 - m * h;
  const M1 = [X0, top], P = [X0, Y0];
  if (showRays) {
    s += arrowLine(xo, top, (xo + X0) / 2, top, ray, 1.6) + L((xo + X0) / 2, top, X0, top, ray, 1.6);
    s += arrowLine(xo, top, (xo + X0) / 2, (top + Y0) / 2, ray, 1.6) + L((xo + X0) / 2, (top + Y0) / 2, X0, Y0, ray, 1.6);
    const out = (from, dir) => { // reflected ray leaving the mirror toward the left edge
      const k = (from[0] - 30) / Math.max(1e-6, -dir[0]);
      return L(from[0], from[1], from[0] + dir[0] * k, from[1] + dir[1] * k, ray, 1.6);
    };
    if (atF) {
      s += out(M1, [-fl, Y0 - top]) + out(P, [-(X0 - xo), h]);
    } else if (v > 0) {
      for (const Q of [M1, P]) { const d = [xi - Q[0], yi - Q[1]]; s += L(Q[0], Q[1], xi, yi, ray, 1.6) + out([xi, yi], d); }
    } else {
      for (const Q of [M1, P]) {
        const d = [Q[0] - xi, Q[1] - yi];
        s += out(Q, d) + L(Q[0], Q[1], xi, yi, ray, 1.2, 'stroke-dasharray="5 4"');
      }
    }
  }
  if (showImage) {
    if (atF) s += T(150, 40, "Image at infinity", "middle", `font-size="14" fill="${imgC}"`);
    else s += arrowLine(xi, Y0, xi, yi, imgC, 2.4, v < 0 ? 'stroke-dasharray="6 4"' : "") + T(xi, yi + (m < 0 ? 16 : -14), "Image", "middle", `font-size="14" fill="${imgC}"`);
  }
  return wrap(600, 300, s);
}

// ---------- wave ----------
export const WAVE_PARTS = { transverse: ["Crest", "Trough", "Wavelength", "Amplitude"], longitudinal: ["Compression", "Rarefaction", "Wavelength"] };
function wave(f) {
  const lon = f.kind === "longitudinal";
  const names = WAVE_PARTS[lon ? "longitudinal" : "transverse"];
  const mode = f.labels === "letters" ? "letters" : f.labels === "none" ? "none" : "names";
  const t = (i) => (mode === "letters" ? String.fromCharCode(65 + i) : mode === "names" ? names[i] : "");
  const bold = mode === "letters" ? 'font-weight="bold"' : 'font-size="12"';
  let s = "";
  if (!lon) {
    const lam = 160, A = 50, x0 = 40, y0 = 120;
    let d = `M${x0} ${y0}`;
    for (let x = 0; x <= 2.5 * lam; x += 4) d += ` L${r1(x0 + x)} ${r1(y0 - A * Math.sin((2 * Math.PI * x) / lam))}`;
    s += L(20, y0, 470, y0, "#000", 1, 'stroke-dasharray="4 3"') + `<path d="${d}" fill="none" stroke="#000" stroke-width="2"/>`;
    if (mode !== "none") {
      s += T(x0 + lam / 4, y0 - A - 14, t(0), "middle", bold) + T(x0 + (3 * lam) / 4, y0 + A + 16, t(1), "middle", bold);
      s += L(x0 + lam / 4, y0 - A - 4, x0 + lam / 4, 22, "#000", 0.8) + L(x0 + (5 * lam) / 4, y0 - A - 4, x0 + (5 * lam) / 4, 22, "#000", 0.8);
      s += both(x0 + lam / 4, 28, x0 + (5 * lam) / 4, 28) + T(x0 + (3 * lam) / 4, 16, t(2), "middle", bold);
      s += both(x0 + (9 * lam) / 4, y0, x0 + (9 * lam) / 4, y0 - A) + T(x0 + (9 * lam) / 4, y0 - A - 10, t(3), "middle", bold);
    }
    return wrap(490, 200, s);
  }
  const lam = 160, a = 18, d = 8, x0 = 40;
  for (let i = 0; i * d <= 2.6 * lam; i++) { const x = x0 + i * d + a * Math.sin((2 * Math.PI * i * d) / lam); s += L(x, 60, x, 140, "#000", 1.4); }
  if (mode !== "none") {
    s += T(x0 + lam / 2, 44, t(0), "middle", bold) + T(x0 + lam, 44, t(1), "middle", bold);
    s += L(x0 + lam / 2, 148, x0 + lam / 2, 170, "#000", 0.8) + L(x0 + (3 * lam) / 2, 148, x0 + (3 * lam) / 2, 170, "#000", 0.8);
    s += both(x0 + lam / 2, 164, x0 + (3 * lam) / 2, 164) + T(x0 + lam, 180, t(2), "middle", bold);
  }
  return wrap(490, 196, s);
}

// ---------- food chain and food web ----------
function foodWeb(f, o) {
  const links = (Array.isArray(f.links) ? f.links : []).filter((l) => Array.isArray(l) && l.length === 2).map(([a, b]) => [String(a).trim().slice(0, 24), String(b).trim().slice(0, 24)]).filter(([a, b]) => a && b && a !== b).slice(0, 24);
  const names = [...new Set(links.flat())].slice(0, 12);
  if (names.length < 2) return null;
  const level = Object.fromEntries(names.map((n) => [n, 0]));
  for (let k = 0; k < names.length; k++) for (const [a, b] of links) if (level[a] != null && level[b] != null && level[b] < level[a] + 1) level[b] = Math.min(level[a] + 1, 8);
  const maxL = Math.max(...Object.values(level));
  const rows = Array.from({ length: maxL + 1 }, (_, l) => names.filter((n) => level[n] === l));
  const bw = (n) => n.length * 7.5 + 20, BH = 28;
  const green = o.color === false ? "#fff" : "#dff3e4", other = o.color === false ? "#fff" : "#fdf3dc";
  const pos = {};
  let s = "", W, H;
  if (rows.every((r) => r.length === 1)) { // a food chain: left to right
    let x = 14;
    rows.forEach(([n]) => { pos[n] = [x, 20]; x += bw(n) + 50; });
    W = x - 36; H = 70;
  } else { // a food web: producers at the bottom, eaters above
    const colW = Math.max(...names.map(bw)) + 30;
    W = Math.max(...rows.map((r) => r.length)) * colW + 20; H = rows.length * 90 + 10;
    rows.forEach((r, l) => {
      if (l > 0) r.sort((a, b) => avgX(a) - avgX(b));
      r.forEach((n, i) => { pos[n] = [10 + (W - 20) * (i + 0.5) / r.length - bw(n) / 2, H - 50 - l * 90]; });
    });
    function avgX(n) { const xs = links.filter(([, b]) => b === n).map(([a]) => pos[a]?.[0]).filter((x) => x != null); return xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : 0; }
  }
  const chain = rows.every((r) => r.length === 1);
  for (const [a, b] of links) {
    if (!pos[a] || !pos[b]) continue;
    const [ax, ay] = pos[a], [bx, by] = pos[b];
    s += chain ? arrowLine(ax + bw(a) + 4, ay + BH / 2, bx - 4, by + BH / 2) : arrowLine(ax + bw(a) / 2, ay - 2, bx + bw(b) / 2, by + BH + 3, "#000", 1.3);
  }
  for (const n of names) {
    const [x, y] = pos[n];
    s += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(bw(n))}" height="${BH}" rx="6" fill="${level[n] === 0 ? green : other}" stroke="#000" stroke-width="1.4"/>` + T(x + bw(n) / 2, y + BH / 2 + 1, n);
  }
  return wrap(W, H, s);
}

export const SCIENCE_RENDERERS = { atom, ray_diagram: rayDiagram, wave, food_web: foodWeb };
