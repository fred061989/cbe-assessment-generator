// M-Pesa payments for papers (see lib/payments.js). No sign-in needed: a payment belongs to this device
// (and to the account too, when signed in).
//   GET                → { on, price, left }        is paying on, the price, papers already paid for
//   POST { phone, plan } → { id }    plan: "one" or "bundle" (5 papers, signed in only)                     sends the M-Pesa prompt to the phone
//   GET  ?id=<id>      → { status, left }           pending | paid | failed (asks PayHero while pending; &wait=<seconds> waits up to 20 s)
import { db, deviceCookie, deviceOf, getUser, hashOf, ipHash, isOwner, json } from "@/lib/server";
import { BUNDLE, PRICE, cleanPhone, confirmPayment, papersLeft, payOn, payer, paymentFor, startPayment } from "@/lib/payments";

export const maxDuration = 30;

// So nobody can flood a stranger's phone with M-Pesa prompts. A few prompts spread over the day are fine
// (morning, afternoon, evening); many in a short time are stopped:
//   one number: 30 seconds between prompts, at most 3 in 15 minutes, and at most 20 in a day;
//   one network: at most 20 prompts in 10 minutes.
// Counted in generation_log (kind "pay"): a number is kept only as a hash, never the number itself.
// Fails open: if the database cannot count, the prompt is sent.
const MIN = 60_000;
async function promptGuard(req, user, phone) {
  const supa = db();
  if (!supa || isOwner(user)) return { log: async () => {} };
  const num = hashOf("phone:" + phone), net = ipHash(req);
  const since = (ms) => new Date(Date.now() - ms).toISOString();
  const [a, b] = await Promise.all([
    supa.from("generation_log").select("created_at").eq("kind", "pay").eq("ip_hash", num).gte("created_at", since(24 * 60 * MIN)).order("created_at", { ascending: false }).limit(50),
    supa.from("generation_log").select("id", { count: "exact", head: true }).eq("kind", "pay").eq("ip_hash", net).gte("created_at", since(10 * MIN)),
  ]);
  const log = async () => { await supa.from("generation_log").insert([{ ip_hash: num, user_id: user?.id || null, kind: "pay" }, { ip_hash: net, user_id: user?.id || null, kind: "pay" }]); };
  if (a.error || b.error) return { log };
  const ago = (a.data || []).map((r) => Date.now() - new Date(r.created_at).getTime());
  if (ago.some((t) => t < 30_000)) return { error: "We just sent a prompt to this number. Check your phone, or wait a minute and try again." };
  if (ago.filter((t) => t < 15 * MIN).length >= 3) return { error: "Several prompts were sent to this number just now. Please wait 15 minutes and try again." };
  if (ago.length >= 20) return { error: "Too many M-Pesa prompts to this number today. Please try again tomorrow." };
  if ((b.count || 0) >= 20) return { error: "Many M-Pesa prompts were sent from this network just now. Please wait a few minutes and try again." };
  return { log };
}

function withDevice(device, res) {
  if (device.fresh) res.headers.append("set-cookie", deviceCookie(device));
  return res;
}

export async function GET(req) {
  const device = deviceOf(req);
  const who = payer(await getUser(req), device);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return withDevice(device, json({ on: payOn(), price: PRICE, bundle: BUNDLE, left: device.fresh && !who.user ? 0 : await papersLeft(who) }));
  let row = await confirmPayment(await paymentFor(who, id));
  if (!row) return json({ error: "Payment not found." }, 404);
  // wait=<seconds> (20 at most): hold the answer and check again every 1.5 seconds, so the page hears
  // "paid" the moment PayHero says so (one slow phone request instead of many).
  const until = Date.now() + Math.min(20, Math.max(0, Number(new URL(req.url).searchParams.get("wait")) || 0)) * 1000;
  while (row.status === "pending" && Date.now() < until) {
    await new Promise((r) => setTimeout(r, 1500));
    row = await confirmPayment((await paymentFor(who, id)) || row);
  }
  return json({ status: row.status, left: row.status === "paid" ? await papersLeft(who) : 0 });
}

export async function POST(req) {
  if (!payOn()) return json({ error: "Paying by M-Pesa is coming soon." }, 503);
  const device = deviceOf(req);
  const who = payer(await getUser(req), device);
  const { phone: raw, plan } = await req.json().catch(() => ({}));
  const phone = cleanPhone(raw);
  if (!phone) return json({ error: "Type a Safaricom M-Pesa number, like 0712 345 678." }, 400);
  const guard = await promptGuard(req, who.user, phone);
  if (guard.error) return json({ error: guard.error }, 429);
  await guard.log().catch(() => {});
  try {
    return withDevice(device, json({ id: await startPayment(who, phone, new URL(req.url).origin, plan === "bundle" ? "bundle" : "one") }));
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}
