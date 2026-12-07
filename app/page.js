"use client";
// One page, three views: generator (default), ?take=<id> for learners, ?results=<id>&key=<k> for teachers.
import { useEffect, useState } from "react";
import Generator from "@/components/Generator";
import TakeTest from "@/components/TakeTest";
import Results from "@/components/Results";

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
