// The checker sees each drawn figure as a picture, not only as its data, so it can tell when a drawing does not
// match its question (a right angle missing, a label on the wrong side). Server only. Figures are drawn with
// lib/figures.js and turned into PNG with resvg. Anything that cannot be drawn here is left out, and the checker
// still reads the figure's data.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderFigure } from "./figures";
import { addDrawn, drawnIds } from "./pictures";

let Resvg;
const FONT = path.join(process.cwd(), "public", "fonts", "LiberationSerif-Regular.ttf");
const DRAWN_DIR = path.join(process.cwd(), "public", "drawn");
const MAX_PICTURES = 12; // per checker call
const cache = new WeakMap();

async function resvg() {
  if (Resvg === undefined) Resvg = await import("@resvg/resvg-js").then((m) => m.Resvg).catch(() => null);
  return Resvg;
}

// PNG (base64) of one figure, or null.
export async function figurePng(fig) {
  if (!fig || typeof fig !== "object" || fig.kind === "upload") return null;
  if (cache.has(fig)) return cache.get(fig);
  let out = null;
  try {
    // Young-class drawings: their outlines are read from public/drawn first.
    for (const id of drawnIds(fig)) addDrawn(id, JSON.parse(await readFile(path.join(DRAWN_DIR, `${id}.json`), "utf8").catch(() => "null")));
    if (!drawnIds(fig).length) {
      const svg = renderFigure(fig, { color: false });
      const R = svg && (await resvg());
      if (R) {
        const png = new R(svg, { background: "#ffffff", fitTo: { mode: "width", value: 520 }, font: { loadSystemFonts: false, fontFiles: [FONT], defaultFontFamily: "Liberation Serif", sansSerifFamily: "Liberation Serif", serifFamily: "Liberation Serif" } }).render().asPng();
        out = Buffer.from(png).toString("base64");
      }
    }
  } catch {
    out = null;
  }
  cache.set(fig, out);
  return out;
}

// The pictures for some checker items, as message blocks: a short label, then the image.
export async function figureBlocks(items) {
  const blocks = [];
  for (const { q, no } of items) {
    const figs = [["", q.figure], ...(q.parts || []).map((p, i) => [` part (${"abcdefgh"[i]})`, p.figure])].filter(([, f]) => f);
    for (const [where, f] of figs) {
      if (blocks.length / 2 >= MAX_PICTURES) return blocks;
      const png = await figurePng(f);
      if (png) blocks.push({ type: "text", text: `Picture for Q${no}${where}:` }, { type: "image", source: { type: "base64", media_type: "image/png", data: png } });
    }
  }
  return blocks;
}
