// Daily clean-up (Vercel Cron, see vercel.json): deletes learners' drawing pictures older than 60 days.
// Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set in the project's settings.
import { db, json } from "@/lib/server";
import { deleteOldImages } from "@/lib/answerImages";
import { deleteOldReady } from "@/lib/ready";

export const maxDuration = 60;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "Not allowed" }, 401);
  const supa = db();
  if (!supa) return json({ error: "Storage not set up" }, 503);
  const r = await deleteOldImages(supa);
  console.log(JSON.stringify({ event: "answer_images_cleanup", ...r }));
  // Papers kept for a phone that lost its internet (lib/ready.js): a day is enough.
  const ready = await deleteOldReady(supa).catch((e) => ({ error: e.message }));
  console.log(JSON.stringify({ event: "ready_cleanup", ...ready }));
  return json({ ...r, ready });
}
