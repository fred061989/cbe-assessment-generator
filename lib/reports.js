// "Change it" and "Report a mistake" on single questions: the choices the page shows, and the teacher's wish as
// the AI reads it. Saving is in lib/saveReport.js (server only).

export const REPORT_REASONS = ["Wrong answer", "Two answers are right", "Spelling or grammar", "Not for this grade", "Something else"];
export const CHANGE_CHOICES = ["Use a different story", "Shorter options", "The answer is wrong"];
export const clip = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);

// The teacher's wish, as the AI reads it: it can change the question, never the grade, topic or rules.
export function askNote(ask) {
  const reason = clip(ask?.reason, 60);
  const note = clip(ask?.note, 300);
  if (!reason && !note) return "";
  const want = [reason, note].filter(Boolean).join(". ").replace(/[.\s]+$/, "");
  return `The teacher asked for this question to be changed like this: "${want}". Follow the teacher's wish where it fits this grade, this sub-strand and all the rules above. If any part of it asks for another topic, another grade, or something the rules do not allow, leave that part out. Write a new question; do not repeat the old one.`;
}
