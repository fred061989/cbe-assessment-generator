import { saveReport } from "@/lib/saveReport";
import { json } from "@/lib/server";
import { markDown } from "@/lib/library";

// "Report a mistake" on a question (from the marking scheme). Nothing about the teacher is saved.
export async function POST(req) {
  try {
    const { config, question, reason, note, bankId } = await req.json();
    if (!question || !reason) return json({ error: "Choose what is wrong first." }, 400);
    await saveReport({ kind: bankId ? "bank" : "report", reason, note: bankId ? `${note || ""} [bank ${String(bankId).slice(0, 36)}]`.trim() : note, config, question });
    // A question-bank question reported as wrong or copied is marked down: after two, it leaves the bank.
    if (bankId) await markDown(bankId);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "We could not send your report. Please try again." }, 500);
  }
}
