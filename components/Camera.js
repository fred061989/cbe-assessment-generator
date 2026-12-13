"use client";
// The camera inside the page: "Take a photo" opens it on every phone and laptop, even in browsers
// that ignore the camera request on a file input (laptops, Opera Mini, the WhatsApp and Facebook
// browsers). The teacher can take several pages, then taps Done. Photos stay on the device until then.
// If the camera cannot start, the teacher can use the phone's own camera app instead (onFallback).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFullScreen } from "@/lib/fullScreen";

export default function Camera({ max = 6, onDone, onClose, onFallback }) {
  const video = useRef(null);
  const stream = useRef(null);
  const [shots, setShots] = useState([]); // { file, url }
  const [state, setState] = useState("starting"); // starting | ready | failed
  const [why, setWhy] = useState("");
  const view = useRef(null);
  useFullScreen(view); // leaving full screen keeps the photos; Cancel or Done closes the camera

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind does not scroll
    return () => { document.body.style.overflow = before; };
  }, []);

  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NoSupport" });
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (stop) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        video.current.srcObject = s;
        await video.current.play().catch(() => {});
        setState("ready");
      } catch (e) {
        setWhy(e.name === "NotAllowedError" || e.name === "SecurityError"
          ? "The camera is blocked for this site. Allow the camera in your browser settings and try again, or use your phone's camera app."
          : e.name === "NotFoundError" || e.name === "OverconstrainedError"
          ? "We could not find a camera on this device."
          : "This browser cannot open the camera here. Use your phone's camera app instead.");
        setState("failed");
      }
    })();
    return () => { stop = true; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const urls = useRef([]);
  urls.current = shots.map((s) => s.url);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function snap() {
    const v = video.current;
    if (!v?.videoWidth || shots.length >= max) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `Photo ${shots.length + 1}.jpg`, { type: "image/jpeg" });
      setShots((x) => [...x, { file, url: URL.createObjectURL(blob) }]);
    }, "image/jpeg", 0.92);
  }

  const remove = (i) => setShots((x) => { URL.revokeObjectURL(x[i].url); return x.filter((_, j) => j !== i); });
  const full = shots.length >= max;

  // Drawn straight on the page body, so no header or side panel can sit on top of it.
  return createPortal(
    <div className="camera" ref={view} role="dialog" aria-modal="true" aria-label="Camera">
      <div className="camera-view">
        <video ref={video} playsInline muted />
        {state === "starting" && <p className="camera-msg"><span className="spin" /> Opening the camera…</p>}
        {state === "failed" && (
          <div className="camera-msg">
            <p>{why}</p>
            <button className="btn primary" onClick={onFallback}>📷 Use the phone's camera app</button>
          </div>
        )}
      </div>
      {shots.length > 0 && (
        <div className="camera-shots">
          {shots.map((s, i) => (
            <button key={s.url} onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`}>
              <img src={s.url} alt={`Photo ${i + 1}`} /><span>✕</span>
            </button>
          ))}
        </div>
      )}
      <div className="camera-bar">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="camera-snap" onClick={snap} disabled={state !== "ready" || full} aria-label="Take the photo" />
        <button className="btn primary" onClick={() => onDone(shots.map((s) => s.file))} disabled={!shots.length}>
          Done{shots.length ? ` (${shots.length})` : ""}
        </button>
      </div>
      {state !== "failed" && <p className="camera-tip">{full ? `That is the most for one paper (${max}).` : "Hold the page flat, in good light. Take one photo for each page."}</p>}
    </div>,
    document.body
  );
}
