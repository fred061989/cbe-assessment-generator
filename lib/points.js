// What happens when a paid paper is first printed: each question-bank question in it counts as used once more.
import { db } from "./server";

export async function countPrint(bankIds, { key } = {}) {
  const supa = db();
  if (!supa || !bankIds.length || !key) return;
  const { data } = await supa.from("question_bank").select("id, uses").in("id", bankIds);
  await Promise.allSettled((data || []).map((r) => supa.from("question_bank").update({ uses: r.uses + 1 }).eq("id", r.id)));
}
