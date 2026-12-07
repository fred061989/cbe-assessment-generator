"use client";
// A drawing space for online tests: the learner draws with a finger, stylus or mouse on the same
// box, grid or dots the printed paper has. Each finished stroke saves the drawing as a PNG data URL.
import { useEffect, useRef, useState } from "react";
import { SPACE_HEIGHTS, answerSpaceSvg } from "@/lib/figures";

const W = 620; // the answer space's width in the paper's units
const SCALE = 2; // canvas pixels per unit, so lines stay sharp on phones

export default function DrawPad({ space, value, onChange }) {
  const h = SPACE_HEIGHTS[space?.size] || SPACE_HEIGHTS.m;
  const canvas = useRef(null);
  const bg = useRef(null); // the grid or dots, and any earlier drawing restored from this device
  const strokes = useRef([]);
  const cur = useRef(null);
  const [tool, setTool] = useState("pen");
  const [count, setCount] = useState(0);

  const ctx = () => canvas.current.getContext("2d");
  function paint() {
    const c = ctx();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W * SCALE, h * SCALE);
    if (bg.current) c.drawImage(bg.current, 0, 0, W * SCALE, h * SCALE);
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const s of strokes.current) line(c, s);
  }
  function line(c, s) {
    c.strokeStyle = s.rubber ? "#fff" : "#111";
    c.lineWidth = s.rubber ? 14 : 2.2;
    c.beginPath();
    s.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (s.pts.length === 1) c.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
    c.stroke();
  }
  function loadBackground(src) {
    const img = new Image();
    img.onload = () => { bg.current = img; paint(); };
    img.src = src;
  }

  useEffect(() => {
    // Start from the saved drawing if there is one (it already includes the grid), else the empty space.
    loadBackground(value || "data:image/svg+xml;charset=utf-8," + encodeURIComponent(answerSpaceSvg(space, W)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const point = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * h];
  };
  function down(e) {
    e.preventDefault();
    canvas.current.setPointerCapture?.(e.pointerId);
    cur.current = { rubber: tool === "rubber", pts: [point(e)] };
    strokes.current.push(cur.current);
    paint();
  }
  function move(e) {
    if (!cur.current) return;
    e.preventDefault();
    cur.current.pts.push(point(e));
    const c = ctx();
    line(c, { ...cur.current, pts: cur.current.pts.slice(-2) });
  }
  function up() {
    if (!cur.current) return;
    cur.current = null;
    setCount(strokes.current.length);
    onChange(canvas.current.toDataURL("image/png"));
  }
  function undo() {
    strokes.current.pop();
    paint();
    setCount(strokes.current.length);
    onChange(strokes.current.length || value ? canvas.current.toDataURL("image/png") : "");
  }
  function clear() {
    if (!confirm("Clear your drawing?")) return;
    strokes.current = [];
    loadBackground("data:image/svg+xml;charset=utf-8," + encodeURIComponent(answerSpaceSvg(space, W)));
    setCount(0);
    onChange("");
  }

  return (
    <div className="drawpad">
      <div className="drawpad-tools">
        <button type="button" className={tool === "pen" ? "on" : ""} onClick={() => setTool("pen")}>✏️ Pen</button>
        <button type="button" className={tool === "rubber" ? "on" : ""} onClick={() => setTool("rubber")}>🧽 Rubber</button>
        <button type="button" onClick={undo} disabled={!count}>↶ Undo</button>
        <button type="button" onClick={clear}>Clear</button>
      </div>
      <canvas ref={canvas} width={W * SCALE} height={h * SCALE} style={{ aspectRatio: `${W} / ${h}` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} />
    </div>
  );
}
