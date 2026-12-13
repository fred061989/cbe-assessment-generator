// Small line icons (24×24, drawn with the current text colour), so buttons look the same on every phone.
const PATHS = {
  book: "M5 4a1 1 0 0 1 1-1h13v15H6.5a1.5 1.5 0 0 0 0 3H19|M5 4v15.5|M9 7h6|M9 11h4",
  notes: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z|M14 3v6h6|M8 13h8|M8 17h5",
  paper: "M9 3h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z|M11 8h5|M11 12h5|M4 8v11a2 2 0 0 0 2 2h9",
  camera: "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z|C12 13.5 3.5",
  image: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z|C9 9.5 1.5|M20 15l-5-5L5 20",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z|M14 3v5h5|M12 12v6|M9 15l3 3 3-3",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z|M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z",
  info: "C12 12 9|M12 11v5|M12 8h.01",
  left: "M19 12H5|M11 6l-6 6 6 6",
  right: "M5 12h14|M13 6l6 6-6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  user: "C12 8 4|M4 21a8 8 0 0 1 16 0",
  download: "M12 4v11|M7 10l5 5 5-5|M5 20h14",
  edit: "M4 20h4L19 9l-4-4L4 16z|M14 6l4 4",
  share: "C6 12 2.5|C18 6 2.5|C18 18 2.5|M8.2 10.8l7.6-3.6|M8.2 13.2l7.6 3.6",
  globe: "C12 12 9|M3 12h18|M12 3a14 14 0 0 1 0 18|M12 3a14 14 0 0 0 0 18",
  down: "M6 9l6 6 6-6",
};

export default function Icon({ name, size = 20, className = "" }) {
  const parts = (PATHS[name] || "").split("|");
  return (
    <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {parts.map((d, i) => {
        if (d.startsWith("C")) { const [cx, cy, r] = d.slice(1).trim().split(/\s+/).map(Number); return <circle key={i} cx={cx} cy={cy} r={r} />; }
        return <path key={i} d={d} />;
      })}
    </svg>
  );
}
