"use client";
// Shows a paper as the pages of its PDF, exactly as it downloads or prints, but only as pictures:
// there is nothing to download, select or copy. Used for the free sample papers.
// Tapping a page opens it large, so a teacher can read the questions on a phone.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BASE } from "@/lib/base";
import { useFullScreen } from "@/lib/fullScreen";

// Sizes in the large view, as parts of the screen width. On a phone the middle one makes the words
// about as big as on a printed page.
const ZOOMS = [1, 1.75, 2.5];

// The page reader's helper starts downloading at once, while the PDF is still being made. One for the whole visit.
let worker = null;
function readerWorker() {
  try { worker ||= new Worker(`${BASE}/pdf.worker.min.mjs`, { type: "module" }); } catch { worker = null; }
  return worker;
}

async function draw(page, width) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: (width / base.width) * ratio });
  const canvas = document.createElement("canvas");
  canvas.width = vp.width;
  canvas.height = vp.height;
  canvas.className = "pdf-page";
  canvas.style.width = `${width}px`;
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
  return canvas;
}

export default function PdfPages({ doc, mode }) {
  const box = useRef(null);
  const pdfRef = useRef(null);
  const [state, setState] = useState("loading");
  const [pages, setPages] = useState(0);
  const [open, setOpen] = useState(null); // page number shown large
  useEffect(() => {
    let stop = false;
    const el = box.current;
    (async () => {
      try {
        setState("loading");
        setOpen(null);
        // Everything the viewer needs downloads at the same time: the PDF maker, its fonts and the page reader.
        const port = readerWorker();
        const [{ prepareImages }, { buildPdf }, pdfjs] = await Promise.all([import("@/lib/rasterize"), import("@/lib/exportPdf").then((m) => { m.loadFonts().catch(() => {}); return m; }), import("pdfjs-dist")]);
        if (port) pdfjs.GlobalWorkerOptions.workerPort = port;
        else pdfjs.GlobalWorkerOptions.workerSrc = `${BASE}/pdf.worker.min.mjs`;
        const images = await prepareImages(doc.paper, { color: doc.header?.colorPictures !== false });
        const { blob } = await buildPdf({ ...doc, images }, mode);
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        if (stop) { pdf.destroy(); return; }
        pdfRef.current = pdf;
        setPages(pdf.numPages);
        el.replaceChildren();
        const width = Math.min(el.clientWidth || 360, 900);
        for (let n = 1; n <= pdf.numPages && !stop; n++) {
          const canvas = await draw(await pdf.getPage(n), width);
          if (stop) return;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pdf-tap";
          btn.setAttribute("aria-label", `Page ${n} of ${pdf.numPages}. Tap to read it large.`);
          btn.onclick = () => setOpen(n);
          btn.appendChild(canvas);
          el.appendChild(btn);
          if (n === 1) setState("ok");
        }
      } catch (e) {
        console.error(e);
        if (!stop) setState("failed");
      }
    })();
    return () => {
      stop = true;
      pdfRef.current?.destroy();
      pdfRef.current = null;
    };
  }, [doc, mode]);
  return (
    <div className="pdf-pages">
      {state === "loading" && <p className="muted pdf-wait"><span className="spin" /> Opening the paper…</p>}
      {state === "failed" && <p className="muted pdf-wait">Could not open the paper. Check your internet and try again.</p>}
      {state === "ok" && <p className="pdf-hint">Tap a page to read it large.</p>}
      <div ref={box} />
      {open && pdfRef.current && <PageZoom pdf={pdfRef.current} n={open} pages={pages} onPage={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

// One page, large, on the whole screen (real full screen where the phone allows it). Scroll to move around it; - and + change the size.
function PageZoom({ pdf, n, pages, onPage, onClose }) {
  const holder = useRef(null);
  const scroller = useRef(null);
  const view = useRef(null);
  useFullScreen(view, onClose); // the phone's back button leaves full screen and closes the page
  const [zoom, setZoom] = useState(0); // starts with the whole width of the page on the screen
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && n < pages) onPage(n + 1);
      if (e.key === "ArrowLeft" && n > 1) onPage(n - 1);
    };
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = was; };
  }, [n, pages, onPage, onClose]);
  useEffect(() => {
    let stop = false;
    (async () => {
      setBusy(true);
      try {
        await new Promise((r) => setTimeout(r, 150)); // let full screen settle, so the page fits the new size
        if (stop) return;
        const fit = Math.min((scroller.current?.clientWidth || window.innerWidth) - 16, 1100);
        const canvas = await draw(await pdf.getPage(n), Math.round(fit * ZOOMS[zoom]));
        if (stop) return;
        holder.current.replaceChildren(canvas);
        scroller.current.scrollTo({ top: 0, left: 0 });
      } catch (e) {
        console.error(e);
      }
      if (!stop) setBusy(false);
    })();
    return () => { stop = true; };
  }, [pdf, n, zoom]);
  // Drawn on the body, so no box around the sample can clip it. React events still reach the
  // view-only wrapper (copy and right-click stay blocked).
  return createPortal(
    <div className="pz" ref={view} role="dialog" aria-modal="true" aria-label={`Page ${n} of ${pages}`}>
      <div className="pz-bar">
        <button type="button" className="pz-btn" onClick={onClose}>Close</button>
        <span className="pz-count">Page {n} of {pages}</span>
        <span className="pz-size">
          <button type="button" className="pz-btn round" aria-label="Smaller" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>−</button>
          <button type="button" className="pz-btn round" aria-label="Bigger" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>+</button>
        </span>
      </div>
      <div className="pz-scroll" ref={scroller}>
        {busy && <p className="pz-wait"><span className="spin" /></p>}
        <div className="pz-page" ref={holder} />
      </div>
      <div className="pz-foot">
        <button type="button" className="pz-btn" disabled={n <= 1} onClick={() => onPage(n - 1)}>‹ Previous</button>
        <button type="button" className="pz-btn" disabled={n >= pages} onClick={() => onPage(n + 1)}>Next page ›</button>
      </div>
    </div>,
    document.body
  );
}
