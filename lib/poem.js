// One poem or song in a whole paper (Fredrick: "we can never have two poems in a single paper"). A question
// has one when its own text is verse: two or more stanzas of short lines, and the words poem, song or verse
// (or shairi, wimbo, ubeti) somewhere in it, or it is the paper's poetry task. A question that only refers to
// a poem printed elsewhere ("Read the poem in question 21 again") has no stanzas, so it does not count.
const POEM_WORD = /\b(poem|poems|song|songs|verse|verses|stanza|stanzas|shairi|mashairi|wimbo|nyimbo|ubeti|beti)\b/i;
function verseShape(text) {
  const blocks = String(text || "").split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
  return blocks.filter((b) => b.length >= 2 && b.every((l) => l.length <= 70) && b.reduce((t, l) => t + l.length, 0) / b.length < 55).length >= 2;
}
export function hasPoem(q, passages = {}) {
  if (!q) return false;
  if (q.passageId) return passages?.[q.passageId]?.kind === "poem";
  // An oral narrative, play or story may hold a short song: it is not the paper's poem.
  if (q.meta?.litPart && q.meta.litPart !== "poem") return false;
  if (!verseShape(q.stem)) return false;
  return q.meta?.litPart === "poem" || POEM_WORD.test(`${q.stem} ${(q.parts || []).map((p) => p.text).join(" ")}`);
}
// What a rewrite is told when the paper already has its poem.
export function noPoemNote(no) {
  return `Do NOT write a poem, song or verse of your own: the paper already has its one poem${no ? `, in question ${no}` : ""}. ${no ? `If this sub-strand is about poetry, begin the stem with "Read the poem in question ${no} again." and ask about that poem (its message, the persona, mood, rhyme, repetition or other sound features) without writing it out; otherwise use` : "Use"} prose: a short story, letter, dialogue or passage.`;
}
// The poems of a paper, in order: { q, si, qi, no, passageId } (a poem shared by a group counts once).
export function poemsOf(paper) {
  const out = [], seen = new Set();
  let no = 0;
  (paper?.sections || []).forEach((s, si) => (s.questions || []).forEach((q, qi) => {
    no++;
    if (!hasPoem(q, s.passages)) return;
    if (q.passageId) { if (seen.has(q.passageId)) return; seen.add(q.passageId); }
    out.push({ q, si, qi, no, passageId: q.passageId || null });
  }));
  return out;
}
