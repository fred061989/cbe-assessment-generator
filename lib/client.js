"use client";
// Browser helpers: Supabase auth (optional), API calls, local history, downloads.
import { createClient } from "@supabase/supabase-js";
import { cleanSupabaseUrl } from "./paper";
import { BASE } from "./base";

let supa;
export function supabase() {
  const url = cleanSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (!url || !key) return null;
  if (!supa) supa = createClient(url, key);
  return supa;
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const s = supabase();
  if (s) {
    const { data } = await s.auth.getSession();
    if (data?.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  let bad = false;
  try { data = await res.json(); } catch { data = { error: "The server did not answer properly. Please try again." }; bad = true; }
  if (!res.ok || bad) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { data });
  return data;
}

const KEY = "cbe_papers_v1";
export function loadLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
// Papers are kept on this device only: the last 30 for a signed-in teacher, the last 5 otherwise.
export function saveLocal(doc, keep = 30) {
  try {
    const list = loadLocal().filter((d) => d.localId !== doc.localId);
    list.unshift({ ...doc, savedAt: new Date().toISOString() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, keep)));
  } catch { /* storage full or blocked — ignore */ }
}
// The questions of the teacher's last papers for the same class and learning area on this device, so a new paper
// can be totally different (sent with the request, never stored on the server).
export function recentFor(config, papers = 3) {
  const same = loadLocal().filter((d) => d.config?.learningArea === config.learningArea && String(d.config?.grade) === String(config.grade)
    && (d.config?.language || "") === (config.language || "")).slice(0, papers);
  const out = [];
  for (const d of same) for (const s of d.paper?.sections || []) for (const q of s.questions || []) {
    const t = String(q.stem || q.parts?.[0]?.text || "").replace(/\s+/g, " ").trim().slice(0, 150);
    if (t) out.push({ s: q.meta?.subStrand || "", t, ...(q.meta?.bankId != null ? { b: q.meta.bankId } : {}) });
  }
  return out.slice(0, 150);
}
export function removeLocal(localId) {
  try { localStorage.setItem(KEY, JSON.stringify(loadLocal().filter((d) => d.localId !== localId))); } catch {}
}

export function prefs(get, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem("cbe_prefs") || "{}")[get];
    const all = JSON.parse(localStorage.getItem("cbe_prefs") || "{}");
    all[get] = value;
    localStorage.setItem("cbe_prefs", JSON.stringify(all));
  } catch { return undefined; }
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function formatMinutes(min) {
  const m = Number(min) || 0;
  const h = Math.floor(m / 60);
  const r = m % 60;
  const hs = h ? `${h} hour${h > 1 ? "s" : ""}` : "";
  const ms = r ? `${r} minute${r > 1 ? "s" : ""}` : "";
  return [hs, ms].filter(Boolean).join(" ") || "—";
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function whatsappLink(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
