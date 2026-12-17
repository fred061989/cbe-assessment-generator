import { saveReport } from "@/lib/saveReport";
import { json } from "@/lib/server";

// "Report a mistake" on a question (from the marking scheme). Nothing about the teacher is saved.
export async function POST(req) {
  try {
    const { config, question, reason, note } = await req.json();
    if (!question || !reason) return json({ error: "Choose what is wrong first." }, 400);
    await saveReport({ kind: "report", reason, note, config, question });
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "We could not send your report. Please try again." }, 500);
  }
}
