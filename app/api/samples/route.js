import { sampleIndex, samplePaper, samplesFor } from "@/lib/library";
import { json } from "@/lib/server";

// Sample papers change only when the owner makes or redoes one, so the site's cache keeps them.
// A redo changes "v", which changes the address, so the new copy is fetched at once.
const LIST_CACHE = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=86400" };
const PAPER_CACHE = { "Cache-Control": "public, max-age=3600, s-maxage=604800, stale-while-revalidate=604800" };
const SHORT_CACHE = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400" };

// Free sample questions for a class and learning area, so teachers see the quality before they pay.
export async function GET(req) {
  const u = new URL(req.url);
  // ?index=1: which classes have a sample paper.
  if (u.searchParams.get("index")) {
    const list = await sampleIndex();
    return list ? json({ samples: list }, 200, LIST_CACHE) : json({ error: "Could not read the sample papers." }, 503);
  }
  const area = String(u.searchParams.get("area") || "").slice(0, 80);
  const grade = String(u.searchParams.get("grade") || "").slice(0, 10);
  const lang = String(u.searchParams.get("lang") || "").slice(0, 40);
  if (!area || !grade) return json({ error: "Choose a grade and learning area first." }, 400);
  // A whole sample paper when the class has one; otherwise up to 5 sample questions from the library.
  const sample = await samplePaper(area, grade, lang, String(u.searchParams.get("paper") || "own").slice(0, 40));
  if (sample) return json({ paper: sample.paper, config: sample.config }, 200, u.searchParams.get("v") ? PAPER_CACHE : SHORT_CACHE);
  const questions = await samplesFor(area, grade, lang);
  return json({ questions }, 200, questions.length ? SHORT_CACHE : undefined);
}
