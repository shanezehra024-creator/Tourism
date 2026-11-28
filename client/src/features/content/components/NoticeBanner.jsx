import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { getNotice } from "../contentApi.js";
import "../content.css";

const KEY = "dismissedNotice";
const readDismissed = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const writeDismissed = (v) => { try { sessionStorage.setItem(KEY, v); } catch { /* private mode: ignore */ } };

// Road / weather notice set by the owner in the admin panel. No props: it loads its own data.
// Hidden on admin pages. A visitor can close it; a NEW notice message shows again.
export default function NoticeBanner() {
  const isAdmin = useLocation().pathname.startsWith("/admin");
  const [notice, setNotice] = useState(null);
  const [dismissed, setDismissed] = useState(readDismissed);
  const ref = useRef(null);

  useEffect(() => {
    if (isAdmin) return;
    getNotice().then(setNotice).catch(() => setNotice(null)); // no banner if the server is unreachable
  }, [isAdmin]);

  const isVisible = !isAdmin && Boolean(notice?.isActive && notice.message) && dismissed !== notice.message;

  // Tell the navbar how tall the banner is, so it sits underneath instead of behind it
  useEffect(() => {
    const root = document.documentElement;
    if (!isVisible || !ref.current) {
      root.style.setProperty("--notice-offset", "0px");
      return;
    }
    const el = ref.current;
    const update = () => root.style.setProperty("--notice-offset", `${el.offsetHeight}px`);
    update();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.setProperty("--notice-offset", "0px");
    };
  }, [isVisible, notice]);

  if (!isVisible) return null;

  function dismiss() {
    writeDismissed(notice.message);
    setDismissed(notice.message);
  }

  return (
    <div className="notice-banner" role="status" ref={ref}>
      <span>{notice.message}</span>
      <button type="button" className="notice-banner-close" onClick={dismiss} aria-label="Dismiss notice">×</button>
    </div>
  );
}
