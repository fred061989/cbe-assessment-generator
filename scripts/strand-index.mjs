// Writes lib/strandIndex.json: only the strand and sub-strand names, and which classes have a full design.
// The page loads this small file instead of every curriculum design, so it opens much faster.
// Runs before every build (npm run build), so it always matches lib/curriculum.js.
import { writeFileSync } from "node:fs";
import { STRANDS, hasDesign, INDIGENOUS_LANGUAGES } from "../lib/curriculum.js";

const designs = [];
for (const [area, grades] of Object.entries(STRANDS)) for (const g of Object.keys(grades)) if (hasDesign(area, g)) designs.push(`${area}|${g}`);
const out = JSON.stringify({ strands: STRANDS, designs, languages: INDIGENOUS_LANGUAGES });
writeFileSync(new URL("../lib/strandIndex.json", import.meta.url), out + "\n");
console.log(`strandIndex.json: ${Math.round(out.length / 1024)} KB`);
