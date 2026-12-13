"use client";
// Real full screen for the camera and the large page view: the phone's address bar and status bar
// go away, like a camera app. Asked for as the view opens (right after the tap, so the browser
// allows it) and left when it closes. Where a browser cannot do it (iPhone Safari), the view still
// covers the whole page as before.
import { useEffect } from "react";

export function useFullScreen(ref, onLeave) {
  useEffect(() => {
    const el = ref.current;
    const d = document;
    const ask = el && (el.requestFullscreen || el.webkitRequestFullscreen);
    const current = () => d.fullscreenElement || d.webkitFullscreenElement;
    let entered = false;
    const change = () => {
      if (current() === el) entered = true;
      else if (entered) { entered = false; onLeave?.(); } // the back button or a swipe left full screen
    };
    d.addEventListener("fullscreenchange", change);
    d.addEventListener("webkitfullscreenchange", change);
    if (ask && !current()) {
      try {
        const p = ask.call(el, { navigationUI: "hide" });
        p?.catch?.(() => {});
      } catch {}
    }
    return () => {
      d.removeEventListener("fullscreenchange", change);
      d.removeEventListener("webkitfullscreenchange", change);
      if (current() === el) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {});
    };
    // Only when the view opens and closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
