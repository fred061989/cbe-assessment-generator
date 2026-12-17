// M-Pesa payments for papers (see lib/payments.js). No sign-in needed: a payment belongs to this device
// (and to the account too, when signed in).
//   GET                → { on, price, left }        is paying on, the price, papers already paid for
//   POST { phone, plan } → { id }    plan: "one" or "bundle" (5 papers, signed in only)                     sends the M-Pesa prompt to the phone
//   GET  ?id=<id>      → { status, left }           pending | paid | failed (asks PayHero while pending; &wait=<seconds> waits up to 20 s)
import { deviceCookie, deviceOf, getUser, json } from "@/lib/server";
import { BUNDLE, PRICE, cleanPhone, confirmPayment, papersLeft, payOn, payer, paymentFor, startPayment } from "@/lib/payments";

export const maxDuration = 30;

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
  try {
    return withDevice(device, json({ id: await startPayment(who, phone, new URL(req.url).origin, plan === "bundle" ? "bundle" : "one") }));
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}
