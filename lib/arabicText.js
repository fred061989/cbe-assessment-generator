// Arabic (and other right-to-left) text, and Chinese characters, in the PDF.
// pdfmake's font has no Arabic or Chinese letters, and cannot join Arabic letters or write right to left.
// So each line with Arabic or Chinese is drawn by the browser on a canvas (which joins letters and
// handles right-to-left text) and put in the PDF as an image. Arabic uses the Noto Naskh Arabic font;
// Chinese uses the device's own Chinese font (every phone and computer sold today has one).
import { BASE } from "./base";

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const STRONG = /[A-Za-zÀ-ɏ؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const FAMILY = "Noto Naskh Arabic";
const SCALE = 3; // canvas pixels per PDF point, for sharp print
const MAX_WIDTH = 430; // points: fits the question column

// Chinese characters and Chinese punctuation (，。！？：、（）).
const CJK = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const CJK_FONTS = '"Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", "WenQuanYi Zen Hei", "Heiti SC"';

export const hasArabic = (s) => ARABIC.test(String(s || ""));
const needsImage = (s) => hasArabic(s) || CJK.test(String(s || ""));

// A paragraph reads right to left when its first letter is Arabic.
const isRtl = (s) => ARABIC.test(s.match(STRONG)?.[0] || "");

let fontReady;
export function loadArabicFont() {
  if (!fontReady) {
    fontReady = Promise.all(
      [["400", "normal"], ["700", "bold"]].map(async ([w, weight]) => {
        const face = new FontFace(FAMILY, `url(${BASE}/fonts/noto-naskh-arabic-arabic-${w}-normal.woff2)`, { weight });
        document.fonts.add(await face.load());
      })
    ).catch(() => {}); // if the font fails, the device's own Arabic font is used
  }
  return fontReady;
}

// Chinese has no spaces between words, so each Chinese character may start a new line.
const TOKENS = /\s+|[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]|[^\s\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]+/g;

function wrap(ctx, para, max) {
  const words = para.match(TOKENS) || [""];
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line + w;
    if (line.trim() && ctx.measureText(next).width > max) {
      lines.push(line.trim());
      line = w.trim() ? w : "";
    } else line = next;
  }
  if (line.trim() || !lines.length) lines.push(line.trim());
  return lines;
}

// One paragraph of text with Arabic → image nodes, one per printed line.
function paragraphImages(para, { fontSize = 11, bold = false, color = "#000" }) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const rtl = isRtl(para);
  // Arabic lines a little bigger (Naskh looks small at the same size); English lines with a few
  // Arabic words stay the size of the text around them.
  const px = fontSize * (rtl ? 1.15 : 1) * SCALE;
  const font = `${bold ? "bold " : ""}${px}px "${FAMILY}", "Times New Roman", "Liberation Serif", "Noto Serif", ${CJK_FONTS}, serif`;
  ctx.font = font;
  const lineH = Math.ceil(px * (rtl ? 1.75 : 1.5)); // room for vowel marks above and below
  return wrap(ctx, para, MAX_WIDTH * SCALE).map((line) => {
    ctx.font = font;
    const w = Math.max(1, Math.ceil(ctx.measureText(line).width) + 4);
    canvas.width = w;
    canvas.height = lineH;
    ctx.font = font; // resizing the canvas resets its settings
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.fillText(line, rtl ? w - 2 : 2, lineH / 2);
    return { image: canvas.toDataURL("image/png"), width: w / SCALE, alignment: rtl ? "right" : "left" };
  });
}

const plain = (t) => (Array.isArray(t) ? t.map((x) => (typeof x === "string" ? x : plain(x?.text))).join("") : String(t ?? ""));

// Walks a pdfmake content tree and replaces text that has Arabic or Chinese with images.
// Call loadArabicFont() first.
export function fixArabic(node, inherited = {}) {
  if (Array.isArray(node)) return node.map((n) => fixArabic(n, inherited));
  if (!node || typeof node !== "object") return node;
  const style = {
    fontSize: node.fontSize ?? inherited.fontSize,
    bold: node.bold ?? inherited.bold,
    color: node.color ?? inherited.color,
  };
  if (node.text !== undefined && needsImage(plain(node.text))) {
    const { text, fontSize, bold, italics, color, alignment, decoration, ...rest } = node;
    const stack = plain(text)
      .split("\n")
      .flatMap((p) => (needsImage(p) ? paragraphImages(p, style) : [{ text: p || " ", fontSize, bold, italics, color, alignment }]));
    return { ...rest, stack };
  }
  const out = { ...node };
  for (const key of ["stack", "columns", "ol", "ul"]) if (out[key]) out[key] = fixArabic(out[key], style);
  if (out.table?.body) out.table = { ...out.table, body: out.table.body.map((row) => fixArabic(row, style)) };
  return out;
}
