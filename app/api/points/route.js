// A teacher's points for shared questions (lib/points.js).
//   GET  → { points, shared, perPaper, freeThisMonth, canRedeem }
//   POST → turns points into one free paper: the same state, or { error }
import { pointsOf, redeem } from "@/lib/points";
import { deviceOf, getUser, hashOf, json } from "@/lib/server";

export async function GET(req) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to see your points." }, 401);
  return json((await pointsOf(user)) || { points: 0, shared: 0, perPaper: 20, freeThisMonth: 0, canRedeem: false });
}

export async function POST(req) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to use your points." }, 401);
  const r = await redeem(user, hashOf("device:" + deviceOf(req).id));
  return r.error ? json({ error: r.error }, 400) : json(r);
}
