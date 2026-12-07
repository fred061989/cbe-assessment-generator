"use client";
// Picture library gallery: every picture the app can draw, to check them before they go on papers.
import { useState } from "react";
import Figure from "@/components/Figure";
import { PICTURES, PICTURE_GROUPS } from "@/lib/pictures";

const CIRCUITS = [
  { title: "Cells, switch and bulb in series", fig: { type: "circuit", items: ["cell", "cell", "switch", "bulb"] } },
  { title: "Open switch, bulb and ammeter", fig: { type: "circuit", items: ["battery", "switch", "bulb", "ammeter"], open: true } },
  { title: "Two bulbs in parallel", fig: { type: "circuit", items: ["cell", "cell", "switch"], branches: [["bulb"], ["bulb"]] } },
  { title: "Resistor, fuse and motor", fig: { type: "circuit", items: ["battery", "fuse", "resistor", "motor"] } },
];

export default function PicturesPage() {
  const [labels, setLabels] = useState("letters");
  const [color, setColor] = useState(true);
  return (
    <main className="gallery">
      <h1>Picture library</h1>
      <p>These are the pictures the app can put on papers. They are drawn by the app in colour, or in black and white for photocopying.</p>
      <div className="seg">
        {[["letters", "Letters"], ["names", "Part names"], ["none", "No labels"]].map(([v, t]) => (
          <button key={v} className={`btn sm ${labels === v ? "primary" : "ghost"}`} onClick={() => setLabels(v)}>{t}</button>
        ))}
        <span style={{ width: 16 }} />
        {[[true, "Colour"], [false, "Black and white"]].map(([v, t]) => (
          <button key={t} className={`btn sm ${color === v ? "primary" : "ghost"}`} onClick={() => setColor(v)}>{t}</button>
        ))}
      </div>
      {Object.entries(PICTURE_GROUPS).map(([g, title]) => (
        <section key={g}>
          <h2>{title}</h2>
          <div className="gallery-grid">
            {Object.entries(PICTURES).filter(([, p]) => p.group === g).map(([id, p]) => (
              <div key={id} className="gallery-card">
                <Figure fig={{ type: "picture", id, labels, liquid: true, field: true, flame: "non-luminous", ...({ thermometer: { value: 37 }, measuring_cylinder: { value: 46 }, burette: { value: 23.4 }, spring_balance: { value: 3.6 } }[id] || {}) }} maxWidth={360} color={color} />
                <div className="gallery-name">{p.name}</div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Circuits</h2>
        <div className="gallery-grid">
          {CIRCUITS.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={{ ...c.fig, labels }} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
