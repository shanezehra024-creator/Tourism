import { useEffect, useState } from "react";
import { http, unwrap } from "../../services/apiUtils.js";

// Chatwoot live chat (optional). The server says whether it is set up: GET /api/chatwoot/config.
// "checking" -> wait, "chatwoot" -> the Chatwoot bubble is on the page too, "own" -> only our own bot.
// Our bot (ChatWidget) always shows, so if Chatwoot is off, down or blocked, the site still has a chat.
let loading = null;

function loadChatwoot() {
  if (loading) return loading;
  loading = (async () => {
    const config = unwrap(await http.get("/chatwoot/config"));
    if (!config?.enabled) return "own";
    await new Promise((resolve, reject) => {
      window.chatwootSettings = { position: "right", type: "standard", launcherTitle: "Chat with our team" };
      const s = document.createElement("script");
      s.src = `${config.baseUrl}/packs/js/sdk.js`;
      s.async = true;
      s.onload = () => {
        try {
          window.chatwootSDK.run({ websiteToken: config.websiteToken, baseUrl: config.baseUrl });
          resolve();
        } catch (err) { reject(err); }
      };
      s.onerror = () => reject(new Error("Chatwoot script did not load"));
      document.body.appendChild(s);
      setTimeout(() => reject(new Error("Chatwoot took too long")), 10000);
    });
    return "chatwoot";
  })().catch((err) => {
    console.warn(`[chat] live chat is off, only the bot shows: ${err.message}`);
    return "own";
  });
  return loading;
}

// Hide the Chatwoot bubble on admin pages, show it everywhere else.
function setBubble(visible) {
  const apply = () => window.$chatwoot?.toggleBubbleVisibility?.(visible ? "show" : "hide");
  if (window.$chatwoot?.hasLoaded) apply();
  else window.addEventListener("chatwoot:ready", apply, { once: true });
}

// Opens the live chat window (used by the "Live chat with our team" link in the bot).
export const openChatwoot = () => window.$chatwoot?.toggle?.("open");

export function useChatwoot(isAdmin) {
  const [mode, setMode] = useState("checking");
  useEffect(() => {
    let alive = true;
    loadChatwoot().then((m) => alive && setMode(m));
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (mode === "chatwoot") setBubble(!isAdmin);
  }, [mode, isAdmin]);
  return mode;
}
