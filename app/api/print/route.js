// Paying at print (the hub): a paper is free to build and edit, and paid when it is first printed, downloaded,
// shared or put online. The page asks here once per paper (lib/paper.js paidInfo says when):
//   POST { key, qids, bankIds } → { ok: true }        one paid paper taken (or free for the owner)
//                               → 402 { pay: true }   no paid paper left: the payment box opens
// key: the paper's own id on the device; qids: its questions now, so later changes can be counted.
// bankIds: question-bank questions in it, counted as used (and, for shared questions, a point for the teacher
// who shared it: lib/points.js).
import { deviceCookie, deviceOf, getUser, isOwner, json } from "@/lib/server";
import { BUNDLE, PRICE, payOn, payer, takePaper } from "@/lib/payments";
import { countPrint } from "@/lib/points";

export const maxDuration = 30;

export async function POST(req) {
  const device = deviceOf(req);
  const withDevice = (res) => { if (device.fresh) res.headers.append("set-cookie", deviceCookie(device)); return res; };
  const user = await getUser(req);
  const { key, bankIds } = await req.json().catch(() => ({}));
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(String(key || ""))) return json({ error: "This paper could not be found. Please try again." }, 400);
  const ids = (Array.isArray(bankIds) ? bankIds : []).map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 120);
  const free = isOwner(user) || process.env.OPEN_SETTING === "1";
  if (!free) {
    if (!payOn()) return withDevice(json({ error: "Printing your paper is paid. Payment by M-Pesa is coming soon.", pay: true }, 402));
    // A new device has no payments of its own, but a signed-in teacher's papers belong to the account too.
    const took = device.fresh && !user ? null : await takePaper(payer(user, device));
    if (!took) return withDevice(json({ error: `One paper costs KES ${PRICE}. Pay by M-Pesa to print it.`, pay: true, price: PRICE, bundle: BUNDLE }, 402));
  }
  console.log(JSON.stringify({ event: "print_paid", free, bank: ids.length }));
  // Counting uses and points must never stop the paper from printing.
  await countPrint(ids, { key: String(key), user, device: payer(user, device).device, paid: !free }).catch(() => {});
  return withDevice(json({ ok: true }));
}
