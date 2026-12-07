"use client";
// Picture library gallery: every picture the app can draw, to check them before they go on papers.
import { useState } from "react";
import Figure from "@/components/Figure";
import { PICTURES, PICTURE_GROUPS } from "@/lib/pictures";
import { linksFor } from "@/lib/pictureLinks";

const CIRCUITS = [
  { title: "Cells, switch and bulb in series", fig: { type: "circuit", items: ["cell", "cell", "switch", "bulb"] } },
  { title: "Open switch, bulb and ammeter", fig: { type: "circuit", items: ["battery", "switch", "bulb", "ammeter"], open: true } },
  { title: "Two bulbs in parallel", fig: { type: "circuit", items: ["cell", "cell", "switch"], branches: [["bulb"], ["bulb"]] } },
  { title: "Resistor, fuse and motor", fig: { type: "circuit", items: ["battery", "fuse", "resistor", "motor"] } },
];

const SCIENCE = [
  { title: "Atom (dot and cross)", fig: { type: "atom", element: "Na" } },
  { title: "Ion with crosses", fig: { type: "atom", element: "Mg", style: "crosses", charge: 2 } },
  { title: "Ray diagram: concave mirror", fig: { type: "ray_diagram", mirror: "concave", object: "beyond_c" } },
  { title: "Ray diagram: convex mirror", fig: { type: "ray_diagram", mirror: "convex", object: "beyond_c" } },
  { title: "Transverse wave", fig: { type: "wave", kind: "transverse" }, labelled: true },
  { title: "Longitudinal wave", fig: { type: "wave", kind: "longitudinal" }, labelled: true },
  { title: "Food chain", fig: { type: "food_web", links: [["Grass", "Grasshopper"], ["Grasshopper", "Frog"], ["Frog", "Snake"], ["Snake", "Hawk"]] } },
  { title: "Food web", fig: { type: "food_web", links: [["Grass", "Zebra"], ["Grass", "Gazelle"], ["Grass", "Grasshopper"], ["Grasshopper", "Bird"], ["Zebra", "Lion"], ["Gazelle", "Lion"], ["Gazelle", "Cheetah"], ["Bird", "Hawk"]] } },
];

const TECH = [
  { title: "Dimensioning: L shape, chain", fig: { type: "dimensioning", shape: "l_shape" } },
  { title: "Dimensioning: three steps, parallel", fig: { type: "dimensioning", shape: "stepped", style: "parallel" } },
  { title: "Plain scale with a distance to read", fig: { type: "plain_scale", ratio: "1:50", unit: "m", mains: 5, reading: 3.4 } },
  { title: "Oblique: stepped block", fig: { type: "oblique", block: "stepped", sizes: { length: "60", height: "40", depth: "40" } } },
  { title: "Oblique: block with a slot", fig: { type: "oblique", block: "slot" } },
  { title: "Oblique: V-block", fig: { type: "oblique", block: "vee" } },
];

function UsedFor({ id }) {
  const l = linksFor(id);
  return <div className="gallery-used">{l.length ? `Used for: ${l.join(", ")}` : "Not linked to a sub-strand yet"}</div>;
}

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
                <UsedFor id={id} />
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
        <UsedFor id="circuit" />
      </section>
      <section>
        <h2>Technical drawing diagrams</h2>
        <div className="gallery-grid">
          {TECH.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={c.fig} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
              <UsedFor id={c.fig.type} />
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Science diagrams</h2>
        <div className="gallery-grid">
          {SCIENCE.map((c) => (
            <div key={c.title} className="gallery-card">
              <Figure fig={c.labelled ? { ...c.fig, labels } : c.fig} maxWidth={360} color={color} />
              <div className="gallery-name">{c.title}</div>
              <UsedFor id={c.fig.type} />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
