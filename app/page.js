"use client";
// One page, three views: generator (default), ?take=<id> for learners, ?results=<id>&key=<k> for teachers.
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Generator from "@/components/Generator";
// The learner's test and the results load only when their link is opened, so the teacher's page opens fast.
const wait = () => <p className="muted" style={{ textAlign: "center", marginTop: 40 }}><span className="spin" /> Opening…</p>;
const TakeTest = dynamic(() => import("@/components/TakeTest"), { ssr: false, loading: wait });
const Results = dynamic(() => import("@/components/Results"), { ssr: false, loading: wait });

export default function Page() {
  const [view, setView] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("take")) setView({ mode: "take", id: q.get("take") });
    else if (q.get("results")) setView({ mode: "results", id: q.get("results"), key: q.get("key"), scan: q.get("scan") === "1" });
    else setView({ mode: "generate" });
  }, []);
  if (!view) return null;
  if (view.mode === "take") return <TakeTest id={view.id} />;
  if (view.mode === "results") return <Results id={view.id} ownerKey={view.key} startScan={view.scan} />;
  return <Generator />;
}
