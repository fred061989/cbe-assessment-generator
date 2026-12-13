// The question library: checked questions from earlier papers, used again to make papers cheaper and faster.
// - Only questions set from the curriculum (not from a teacher's notes or past paper) are saved, and only
//   after the checker finished and found nothing wrong with them.
// - A story is saved with all its questions, and used again whole.
// - A new paper takes at most half of each part from the library; the AI writes the rest.
// - A signed-in teacher never gets the same library question twice (bank_served). Nothing is stored about
//   teachers who are not signed in.
// - A library question that teachers remake is marked down (bad) and stops being used after two.
// If the tables are missing or Supabase is down, papers are written as before: every step fails open.
import crypto from "node:crypto";
import { db } from "./server";

const WAIT = 4000; // ms: a slow library never holds up a paper
const SIMILAR = 0.8; // word overlap above which a new question counts as a near-copy of a saved one

// Where each new question came from (set when it is written, read when the paper is saved).
export const ORIGIN = new WeakMap();

const within = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), WAIT))]);
const words = (s) => String(s || "").toLowerCase().normalize("NFKC").split(/[^\p{L}]+/u).filter((w) => w.length > 2);

// The words of a question or story, without numbers, to find near-copies.
export function fingerprint(unit) {
  const text = [unit.passage?.text, ...unit.questions.map((q) => [q.stem, ...(q.options || []), ...(q.parts || []).map((p) => p.text)].join(" "))].join(" ");
  return [...new Set(words(text))].sort().slice(0, 400).join(" ");
}
export function similar(a, b) {
  const A = new Set(a.split(" ")), B = new Set(b.split(" "));
  if (!A.size || !B.size) return 0;
  let both = 0;
  for (const w of A) if (B.has(w)) both++;
  return both / (A.size + B.size - both);
}

// What the library can hold for a paper: questions set from the curriculum only.
export function bankFor(c, m, userId) {
  if (c.source !== "curriculum" || String(c.customTopics || "").trim() || !process.env.ANTHROPIC_API_KEY || !db()) return null;
  return { userId: userId || null, taken: new Set() };
}

const subsOf = (topics) => [...new Set((topics || []).map((t) => t.subStrand).filter(Boolean))];

// Units from the library for one part of a paper: { id, n, unit: { questions, passage? } }.
// story: true for a passage with its questions, false for single questions.
export async function draw(bank, c, { kind, marks, part = "", story = false, max = 1, upTo = 99 }) {
  if (!bank || max < 1) return [];
  try {
    const supa = db();
    let q = supa.from("question_bank").select("id, n, unit, uses, sub_strand")
      .eq("area", c.learningArea).eq("grade", String(c.grade)).eq("lang", String(c.language || ""))
      .eq("kind", kind).eq("marks", Number(marks)).eq("part", part).eq("story", story)
      .lte("n", upTo).lt("bad", 2).order("uses", { ascending: true }).limit(60);
    const subs = subsOf(c.topics);
    if (subs.length) q = q.in("sub_strand", subs);
    const res = await within(q);
    let rows = (res?.data || []).filter((r) => !bank.taken.has(r.id));
    if (!rows.length) return [];
    if (bank.userId) {
      const seen = await within(supa.from("bank_served").select("bank_id").eq("user_id", bank.userId).in("bank_id", rows.map((r) => r.id)));
      if (!seen || seen.error) return [];
      const had = new Set((seen.data || []).map((s) => s.bank_id));
      rows = rows.filter((r) => !had.has(r.id));
    }
    // Parts of one paper draw at the same time: what another part took meanwhile is left out here.
    rows = rows.filter((r) => !bank.taken.has(r.id));
    // Least used first, mixed within the same count, and spread over the sub-strands.
    rows.sort((a, b) => a.uses - b.uses || Math.random() - 0.5);
    const out = [], bySub = new Map();
    for (const r of rows) bySub.set(r.sub_strand, [...(bySub.get(r.sub_strand) || []), r]);
    const lists = [...bySub.values()];
    for (let k = 0; out.length < max && lists.some((l) => l.length); k++) {
      const l = lists[k % lists.length];
      if (l.length) out.push(l.shift());
    }
    for (const r of out) bank.taken.add(r.id);
    if (out.length) {
      // Fire and forget: counting uses and what this teacher has had must not hold up the paper.
      Promise.allSettled([
        ...out.map((r) => supa.from("question_bank").update({ uses: r.uses + 1 }).eq("id", r.id)),
        ...(bank.userId ? [supa.from("bank_served").upsert(out.map((r) => ({ user_id: bank.userId, bank_id: r.id })), { onConflict: "user_id,bank_id", ignoreDuplicates: true })] : []),
      ]).catch(() => {});
    }
    return out.map((r) => ({ id: r.id, n: r.n, unit: r.unit }));
  } catch {
    return [];
  }
}

// A library question as it goes into a paper: a fresh copy, marked with its library id.
export function fromBank(q, id) {
  const copy = structuredClone(q);
  delete copy.check;
  delete copy.no;
  copy.meta = { ...(copy.meta || {}), bankId: id };
  return copy;
}

// After the check: saves the paper's new, clean questions and stories.
export async function savePaper(paper, bank) {
  if (!bank || paper.demo || !paper.check?.complete) return 0;
  const units = [];
  for (const s of paper.sections) {
    const groups = new Map();
    for (const q of s.questions) {
      const key = q.passageId || Symbol();
      groups.set(key, [...(groups.get(key) || []), q]);
    }
    for (const [key, qs] of groups) {
      const os = qs.map((q) => ORIGIN.get(q)), o = os[0];
      if (os.some((x) => !x || x.part !== o.part)) continue;
      if (qs.some((q) => q.meta?.bankId || q.check?.status === "flag" || q.figureWarning)) continue;
      const passage = typeof key === "string" ? s.passages?.[key] : null;
      if (typeof key === "string" && !passage) continue;
      // Saved: single questions, comprehension stories and puzzles. Oral, cloze and other passages are always written fresh.
      if (passage ? !["comprehension", "puzzle"].includes(o.part) : o.part && o.part !== "grammar") continue;
      const clean = qs.map((q) => {
        const c = structuredClone(q);
        delete c.check; delete c.no; delete c.passageId; delete c.or;
        return c;
      });
      units.push({ o, unit: { questions: clean, ...(passage ? { passage: { kind: passage.kind, text: passage.text, ...(passage.lang ? { lang: passage.lang } : {}) } } : {}) } });
    }
  }
  if (!units.length) return 0;
  try {
    const supa = db();
    let saved = 0;
    const byKey = new Map();
    for (const u of units) {
      const m = u.unit.questions[0].meta || {};
      const row = {
        area: u.o.area, grade: String(u.o.grade), lang: u.o.lang, kind: u.o.kind, marks: u.o.marks, part: u.o.part || "",
        story: !!u.unit.passage, strand: m.strand || "", sub_strand: m.subStrand || "", difficulty: m.difficulty || "",
        n: u.unit.questions.length, unit: u.unit,
      };
      row.fp = fingerprint(u.unit);
      row.fp_hash = crypto.createHash("sha1").update(row.fp).digest("hex");
      const k = [row.area, row.grade, row.kind, row.sub_strand].join("|");
      byKey.set(k, [...(byKey.get(k) || []), row]);
    }
    for (const rows of byKey.values()) {
      const r0 = rows[0];
      const old = await within(supa.from("question_bank").select("fp").eq("area", r0.area).eq("grade", r0.grade).eq("kind", r0.kind).eq("sub_strand", r0.sub_strand).limit(500));
      if (!old || old.error) return saved;
      const have = (old.data || []).map((x) => x.fp);
      const keep = [];
      for (const r of rows) {
        if (have.some((f) => similar(f, r.fp) >= SIMILAR)) continue;
        have.push(r.fp);
        keep.push(r);
      }
      if (!keep.length) continue;
      const ins = await within(supa.from("question_bank").upsert(keep, { onConflict: "area,grade,kind,fp_hash", ignoreDuplicates: true }));
      if (ins && !ins.error) saved += keep.length;
    }
    console.log(JSON.stringify({ event: "bank_save", units: units.length, saved }));
    return saved;
  } catch {
    return 0;
  }
}

// A teacher remade a library question: mark it down, so weak questions drop out.
export async function markDown(bankId) {
  const supa = db();
  if (!supa || !/^[0-9a-f-]{36}$/i.test(String(bankId || ""))) return;
  try {
    const r = await within(supa.from("question_bank").select("bad").eq("id", bankId).maybeSingle());
    if (r?.data) await within(supa.from("question_bank").update({ bad: r.data.bad + 1 }).eq("id", bankId));
  } catch {}
}
