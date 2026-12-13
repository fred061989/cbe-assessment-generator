"use client";
// Shows a paper as the pages of its PDF, exactly as it downloads or prints, but only as pictures:
// there is nothing to download, select or copy. Used for the free sample papers.
import { useEffect, useRef, useState } from "react";
import { BASE } from "@/lib/base";

export default function PdfPages({ doc, mode }) {
  const box = useRef(null);
  const [state, setState] = useState("loading");
  useEffect(() => {
    let stop = false;
    const el = box.current;
    (async () => {
      try {
        setState("loading");
        const [{ prepareImages }, { buildPdf }, pdfjs] = await Promise.all([import("@/lib/rasterize"), import("@/lib/exportPdf"), import("pdfjs-dist")]);
        pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.min.mjs`;
        const images = await prepareImages(doc.paper, { color: doc.header?.colorPictures !== false });
        const { blob } = await buildPdf({ ...doc, images }, mode);
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        if (stop) return;
        el.replaceChildren();
        const width = Math.min(el.clientWidth || 360, 900);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= pdf.numPages && !stop; n++) {
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const vp = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          canvas.className = "pdf-page";
          canvas.style.width = `${width}px`;
          canvas.setAttribute("aria-label", `Page ${n} of ${pdf.numPages}`);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
          if (stop) return;
          el.appendChild(canvas);
          if (n === 1) setState("ok");
        }
        pdf.destroy();
      } catch (e) {
        console.error(e);
        if (!stop) setState("failed");
      }
    })();
    return () => { stop = true; };
  }, [doc, mode]);
  return (
    <div className="pdf-pages">
      {state === "loading" && <p className="muted pdf-wait"><span className="spin" /> Opening the paper…</p>}
      {state === "failed" && <p className="muted pdf-wait">Could not open the paper. Check your internet and try again.</p>}
      <div ref={box} />
    </div>
  );
}
