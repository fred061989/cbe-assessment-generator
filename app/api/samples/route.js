import { samplePaper, samplesFor } from "@/lib/library";
import { json } from "@/lib/server";

// Free sample questions for a class and learning area, so teachers see the quality before they pay.
export async function GET(req) {
  const u = new URL(req.url);
  const area = String(u.searchParams.get("area") || "").slice(0, 80);
  const grade = String(u.searchParams.get("grade") || "").slice(0, 10);
  const lang = String(u.searchParams.get("lang") || "").slice(0, 40);
  if (!area || !grade) return json({ error: "Choose a grade and learning area first." }, 400);
  // A whole sample paper when the class has one; otherwise up to 5 sample questions from the library.
  const sample = await samplePaper(area, grade, lang, String(u.searchParams.get("paper") || "own").slice(0, 40));
  if (sample) return json({ paper: sample.paper, config: sample.config });
  const questions = await samplesFor(area, grade, lang);
  return json({ questions });
}
