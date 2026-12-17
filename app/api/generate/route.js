import { generatePaper, readPaperLayout, regenerateQuestion } from "@/lib/generate";
import { saveReport } from "@/lib/saveReport";
import { hasSample, keepSample } from "@/lib/library";
import { aiBusy, checkRateLimit, db, deviceCookie, deviceOf, getUser, isOwner, json, questionCap, teacherError } from "@/lib/server";
import { cleanTicket, keepReady, takeReady } from "@/lib/ready";
import { cleanLanguage, isIndigenous } from "@/lib/curriculum";
import { BUNDLE, PRICE, papersLeft, payOn, payer, takePaper } from "@/lib/payments";

export const maxDuration = 300;

const MAX_NOTE_FILES = 6;
const MAX_NOTE_TEXT = 40000; // characters
const MAX_NOTE_DATA = 4_000_000; // base64 characters in all files (Vercel's request limit is 4.5 MB)
const NOTE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

// The teacher's notes are used for this request only and never stored.
function readNotes(notes) {
  if (!notes) return null;
  const text = String(notes.text || "").slice(0, MAX_NOTE_TEXT);
  const files = Array.isArray(notes.files) ? notes.files : [];
  if (files.length > MAX_NOTE_FILES) throw new Error(`Please add at most ${MAX_NOTE_FILES} photos or files.`);
  let size = 0;
  const clean = files.map((f) => {
    if (!NOTE_TYPES.includes(f?.mediaType) || typeof f.data !== "string") throw new Error("Notes must be photos (JPG or PNG) or a PDF.");
    size += f.data.length;
    return { mediaType: f.mediaType, data: f.data };
  });
  if (size > MAX_NOTE_DATA) throw new Error("Your notes are too large. Use fewer photos or a smaller PDF.");
  if (!text.trim() && !clean.length) return null;
  return { text, files: clean };
}

export async function POST(req) {
  try {
    const { config, regenerate, ask, others, poemNo, analyze, notes: rawNotes, model: rawModel, recent: rawRecent, ticket: rawTicket } = await req.json();
    // The questions of the teacher's last papers for this class (from their device), so the new paper is different.
    const recent = (Array.isArray(rawRecent) ? rawRecent : []).slice(0, 150).map((r) => ({
      s: String(r?.s || "").slice(0, 120), t: String(r?.t || "").replace(/\s+/g, " ").slice(0, 150),
      ...(typeof r?.b === "string" || typeof r?.b === "number" ? { b: r.b } : {}),
    })).filter((r) => r.t);
    if (!config?.learningArea || !config?.grade) return json({ error: "Choose a grade and learning area first." }, 400);
    if (isIndigenous(config.learningArea) && !cleanLanguage(config.language)) return json({ error: "Choose the language for this paper first." }, 400);

    // notes: the teacher's own notes. model: a past paper to follow. Both are used once, never stored.
    let notes, model;
    try {
      notes = readNotes(rawNotes);
      model = readNotes(rawModel);
      const size = (x) => (x?.files || []).reduce((n, f) => n + f.data.length, 0);
      if (size(notes) + size(model) > MAX_NOTE_DATA) throw new Error("Your notes and past paper are too large together. Use fewer photos or a smaller PDF.");
    } catch (e) {
      return json({ error: e.message }, 400);
    }
    // Pages from before notes and past paper were separate sent the past paper as notes.
    if (config.source === "like" && !model && notes) { model = notes; notes = null; }

    // "Past paper": read the layout of the teacher's paper (nothing is saved).
    if (analyze) {
      if (!model) return json({ error: "Add the past paper first: photos, a PDF or typed text." }, 400);
      return json({ layout: await readPaperLayout(model) });
    }

    const user = await getUser(req);
    // Remaking one question stays free (a daily cap per network stops misuse).
    if (regenerate) {
      const cap = await questionCap(req, user);
      if (!cap.ok) return json({ error: "You have remade many questions today. Please try again tomorrow." }, 429);
      // Change it: the teacher's wish goes with the question (and is saved, without the teacher's details).
      const question = await regenerateQuestion(config, regenerate, { notes, model, ask, poemNo, others: Array.isArray(others) ? others.slice(0, 40) : [] });
      await cap.log().catch(() => {});
      if (ask) await saveReport({ kind: "change", reason: ask.reason, note: ask.note, config, question: regenerate }).catch(() => {});
      return json({ question });
    }

    const device = deviceOf(req);
    const withDevice = (res) => { if (device.fresh) res.headers.append("set-cookie", deviceCookie(device)); return res; };
    // Setting a paper is paid (lib/payments.js): one paper is taken before setting starts, and given back if it fails.
    const paid = !isOwner(user) && process.env.OPEN_SETTING !== "1";
    let giveBack = null;
    if (paid) {
      if (!payOn()) return withDevice(json({ error: "Setting your own paper is paid. Payment by M-Pesa is coming soon. For now, see a sample paper for your class.", pay: true }, 402));
      // A new device has no payments of its own, but a signed-in teacher's papers belong to the account too.
      giveBack = device.fresh && !user ? null : await takePaper(payer(user, device));
      if (!giveBack) return withDevice(json({ error: `One paper costs KES ${PRICE}. Pay by M-Pesa to set it.`, pay: true, price: PRICE, bundle: BUNDLE }, 402));
    }
    let paper, rl;
    try {
      rl = paid ? { ok: true, log: async () => {} } : await checkRateLimit(req, user, device);
      if (!rl.ok) {
        return withDevice(json({ error: rl.daily
          ? `You have reached today's free limit of ${rl.limit} papers. Please try again tomorrow.`
          : `You have used your ${rl.limit} free papers for this year. Buying more papers is coming soon.`, limit: true }, 429));
      }
      // The owner's first paper from the curriculum for a class becomes its free sample paper (read only).
      const fromCurriculum = !notes && !model && (config.source || "curriculum") === "curriculum" && !String(config.customTopics || "").trim();
      const sample = isOwner(user) && fromCurriculum && !(await hasSample(config));
      paper = await generatePaper(config, { notes, model, userId: user?.id, sample, recent: sample ? [] : recent });
      if (sample) await keepSample(config, paper).catch(() => {});
    } catch (e) {
      // Setting failed: the paid paper is given back, so the teacher can try again.
      if (giveBack) await giveBack().catch((x) => console.error("payments: give back failed", x.message));
      throw e;
    }
    // Counted only once the paper is made: a paper that fails does not use up a free paper.
    await rl.log().catch((e) => console.error("free papers: log failed", e.message));
    // Paid papers still left (from a 5-paper bundle), so the teacher knows.
    const paidLeft = giveBack ? await papersLeft(payer(user, device)).catch(() => null) : null;
    const answer = { paper, ...(rl.left !== undefined ? { freeLeft: rl.left } : {}), ...(paidLeft ? { paidLeft } : {}) };
    // Kept for a day, in case the phone lost its internet while it waited (GET below gives it back).
    await keepReady(db(), cleanTicket(rawTicket), answer).catch(() => {});
    return withDevice(json(answer));
  } catch (e) {
    console.error(e);
    // Too many papers at once: the page waits about a minute and tries again (a paid paper was given back above).
    if (aiBusy(e)) {
      console.log(JSON.stringify({ event: "ai_busy", status: e.status }));
      return json({ error: "Many teachers are setting papers right now. Please wait a minute.", busy: true }, 503);
    }
    return json({ error: teacherError(e, "Generation failed. Please try again.") }, 500);
  }
}

// A paper whose answer did not reach the phone: the page asks again with its ticket (lib/ready.js).
export async function GET(req) {
  const ticket = cleanTicket(new URL(req.url).searchParams.get("ticket"));
  if (!ticket) return json({ error: "No ticket." }, 400);
  const answer = await takeReady(db(), ticket).catch(() => null);
  return answer ? json(answer) : json({ waiting: true }, 404);
}
