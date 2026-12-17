"use client";
import { useEffect, useRef, useState } from "react";
import { BASE } from "@/lib/base";

// On a phone the paper is shown as its printed pages: the same PDF the Download button makes,
// drawn page by page. The teacher pinches to zoom. If anything fails, onFail() shows the normal view.
export default function PrintPages({ makeDoc, mode, version, headerKey, onFail }) {
  const box = useRef(null);
  const [pages, setPages] = useState([]);
  const [busy, setBusy] = useState(true);
  const shown = useRef([]);
  // Old page pictures are freed once new ones replace them, and when the view closes.
  const show = (list) => { const keep = new Set(list.map((p) => p.url)); shown.current.forEach((p) => keep.has(p.url) || URL.revokeObjectURL(p.url)); shown.current = list; setPages(list); };
  useEffect(() => () => shown.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  useEffect(() => {
    let stop = false;
    const made = [];
    setBusy(true);
    // A short wait, so quick edits draw the pages only once.
    const t = setTimeout(async () => {
      try {
        const [d, maker, pdfjs] = await Promise.all([makeDoc(), import("@/lib/exportPdf"), import("pdfjs-dist/legacy/build/pdf.mjs")]);
        const { blob } = await maker.buildPdf(d, mode);
        if (stop) return;
        pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.legacy.min.mjs`;
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        // Sharp enough to zoom in twice; not so big that a cheap phone runs out of memory.
        const want = Math.min(1700, Math.max(900, (box.current?.clientWidth || 380) * (window.devicePixelRatio || 1) * 2));
        const out = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          if (stop) break;
          const page = await pdf.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: want / base.width });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
          const b = await new Promise((r) => canvas.toBlob(r, "image/png"));
          const url = URL.createObjectURL(b);
          made.push(url);
          out.push({ url, w: canvas.width, h: canvas.height });
          canvas.width = canvas.height = 0;
          // The first page shows at once, with the old pages after it until the new ones are ready.
          if (i === 1 && !stop) { show([out[0], ...shown.current.slice(1)]); setBusy(false); }
        }
        pdf.destroy();
        if (!stop) { show(out); setBusy(false); }
      } catch (e) {
        console.error(e);
        if (!stop) onFail?.();
      }
    }, 300);
    return () => { stop = true; clearTimeout(t); setTimeout(() => made.forEach((u) => shown.current.some((p) => p.url === u) || URL.revokeObjectURL(u)), 0); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, headerKey, mode]);

  return (
    <div className="print-pages" ref={box}>
      <p className="print-hint">{busy && !pages.length ? "Getting the pages ready…" : "This is how it prints. Pinch to zoom."}</p>
      {pages.map((p, i) => (
        <img key={p.url} src={p.url} width={p.w} height={p.h} alt={`Page ${i + 1}`} className="print-page" />
      ))}
    </div>
  );
}
