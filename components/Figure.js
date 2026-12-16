"use client";
// Shows a question's figure: a drawn diagram (SVG from data) or a teacher-uploaded image.
import { useEffect, useState } from "react";
import { answerSpaceSvg, renderFigure, safeImageSrc, svgSize } from "@/lib/figures";
import { drawnIds, loadDrawn } from "@/lib/pictures";

export default function Figure({ fig, maxWidth = 420, color = true }) {
  // A young-class drawing is fetched the first time it is shown, then the figure draws again.
  const [, setLoaded] = useState(0);
  const need = drawnIds(fig).join(",");
  useEffect(() => {
    if (need) loadDrawn(need.split(",")).then(() => setLoaded((n) => n + 1));
  }, [need]);
  if (!fig) return null;
  if (fig.kind === "upload") {
    const src = safeImageSrc(fig.src);
    if (!src) return null;
    return (
      <figure className="fig">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={fig.caption || "Figure"} style={{ maxWidth: Math.min(maxWidth, 520) }} />
        {fig.caption && <figcaption>{fig.caption}</figcaption>}
      </figure>
    );
  }
  const svg = renderFigure(fig, { color });
  if (!svg) return <div className="fig-missing">Diagram could not be drawn — edit or remove it.</div>;
  const { width } = svgSize(svg);
  return (
    <figure className="fig">
      <div className="fig-svg" style={{ maxWidth: Math.min(maxWidth, width) }} dangerouslySetInnerHTML={{ __html: svg }} />
      {fig.caption && <figcaption>{fig.caption}</figcaption>}
    </figure>
  );
}

export function AnswerSpace({ space }) {
  return <div className="answer-space" dangerouslySetInnerHTML={{ __html: answerSpaceSvg(space, 620) }} />;
}
