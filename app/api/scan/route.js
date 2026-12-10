// Scan-and-mark for printed scripts (teacher only).
//   POST { id, key, pages: [dataUrl] }            → the AI reads and marks one script; nothing is saved.
//   POST { id, key, save: { name, adm, marks } }  → saves the result the teacher checked.
// The photos are used for this request only and never stored.
import { db, getUser, json, teacherError } from "@/lib/server";
import { MAX_PAGES, draftFrom, finalMarks, readScript, scanItems } from "@/lib/scan";

export const maxDuration = 180;
const MAX_DATA = 4_000_000; // base64 characters in all photos (Vercel's request limit is 4.5 MB)
const DATA_URL = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/;

export async function POST(req) {
  // Switched off until Fredrick turns it on (SCAN_ENABLED=1 in Vercel).
  if (process.env.SCAN_ENABLED !== "1") return json({ error: "Marking printed scripts is coming soon." }, 403);
  const supa = db();
  if (!supa) return json({ error: "Online features are not set up yet." }, 503);
  const { id, key, pages, save } = await req.json();
  const { data: a } = await supa.from("assessments").select("id, owner_key, user_id, paper").eq("id", id).maybeSingle();
  if (!a) return json({ error: "Paper not found." }, 404);
  const user = await getUser(req);
  if (key !== a.owner_key && !(user && user.id === a.user_id)) return json({ error: "Not allowed" }, 403);

  if (save) {
    const name = String(save.name || "").trim();
    if (!name) return json({ error: "Type the learner's name first." }, 400);
    const r = finalMarks(a.paper, save.marks);
    const { error } = await supa.from("submissions").insert({
      assessment_id: id,
      learner_name: name.slice(0, 120),
      adm_no: String(save.adm || "").trim().slice(0, 40),
      answers: { ...r.answers, _scan: true },
      marks: r.marks,
      score: r.score,
      total: r.total,
    });
    if (error) return json({ error: error.message }, 500);
    return json({ saved: true, score: r.score, total: r.total });
  }

  if (!Array.isArray(pages) || !pages.length) return json({ error: "Add photos of the script first." }, 400);
  if (pages.length > MAX_PAGES) return json({ error: `Add at most ${MAX_PAGES} pages for one learner.` }, 400);
  let size = 0;
  const imgs = [];
  for (const p of pages) {
    const m = DATA_URL.exec(String(p || ""));
    if (!m) return json({ error: "Photos must be JPG or PNG." }, 400);
    size += m[2].length;
    imgs.push({ mediaType: `image/${m[1]}`, data: m[2] });
  }
  if (size > MAX_DATA) return json({ error: "The photos are too large. Use fewer pages." }, 413);

  if (!process.env.ANTHROPIC_API_KEY) {
    const demo = draftFrom(scanItems(a.paper), { name: "", adm: "", items: [] });
    return json({ draft: demo, demo: true });
  }
  try {
    const draft = await readScript(a.paper, imgs);
    console.log(JSON.stringify({ event: "scan_script", pages: imgs.length, items: Object.keys(draft.marks).length, unsure: Object.values(draft.marks).filter((m) => m.unsure).length }));
    return json({ draft });
  } catch (e) {
    console.error(e);
    return json({ error: teacherError(e, "Could not read the script. Try again.") }, 500);
  }
}
