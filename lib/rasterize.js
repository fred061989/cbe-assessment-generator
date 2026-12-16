"use client";
// Turns figures and drawing spaces into PNG images for the PDF and Word exporters.
import { answerSpaceSvg, isDrawing, renderFigure, safeImageSrc, svgSize } from "./figures";
import { drawnIds, loadDrawn } from "./pictures";
import { numbered } from "./paper";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load an image in the paper."));
    img.src = src;
  });
}

async function toPng(src, width, height, scale = 2) {
  const img = await loadImage(src);
  const w = width || img.naturalWidth, h = height || img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/png"), width: w, height: h };
}

const svgUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

export async function figureImage(fig, opts = {}) {
  if (!fig) return null;
  if (fig.kind === "upload") {
    const src = safeImageSrc(fig.src);
    return src ? toPng(src, null, null, 1) : null;
  }
  await loadDrawn(drawnIds(fig));
  const svg = renderFigure(fig, opts);
  if (!svg) return null;
  const { width, height } = svgSize(svg);
  return toPng(svgUrl(svg), width, height);
}

// Returns { "q3": img, "q7.1": img (drawing space), "q7.1s": img (model answer) }
// opts.color: false makes library pictures black and white.
export async function prepareImages(paper, opts = {}) {
  const out = {};
  const jobs = [];
  for (const s of numbered(paper)) {
    for (const q of s.questions) {
      if (q.figure) jobs.push(figureImage(q.figure, opts).then((img) => img && (out[`q${q.no}`] = img)));
      (q.parts || []).forEach((p, i) => {
        if (isDrawing(p.answerSpace)) {
          const svg = answerSpaceSvg(p.answerSpace, 620);
          const { width, height } = svgSize(svg);
          jobs.push(toPng(svgUrl(svg), width, height).then((img) => (out[`q${q.no}.${i}`] = img)));
        }
        if (p.answerFigure) jobs.push(figureImage(p.answerFigure, opts).then((img) => img && (out[`q${q.no}.${i}s`] = img)));
      });
    }
  }
  await Promise.allSettled(jobs); // a broken image is left out rather than blocking the download
  return out;
}

// Shrinks a photo before upload so papers stay light on mobile data.
export async function compressImage(file, maxSide = 1200) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
