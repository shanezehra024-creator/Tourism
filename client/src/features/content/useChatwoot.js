import { useEffect, useState } from "react";
import { http, unwrap } from "../../services/apiUtils.js";

// Chatwoot live chat (optional). The server says whether it is set up: GET /api/chatwoot/config.
// "checking" -> wait, "chatwoot" -> the Chatwoot bubble is on the page, "own" -> show our own chat widget.
// Anything going wrong (server off, Chatwoot down, blocked script) falls back to "own", so the site always has a chat.
let loading = null;

function loadChatwoot() {
  if (loading) return loading;
  loading = (async () => {
    const config = unwrap(await http.get("/chatwoot/config"));
    if (!config?.enabled) return "own";
    await new Promise((resolve, reject) => {
      window.chatwootSettings = { position: "right", type: "standard", launcherTitle: "Chat with us" };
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
    console.warn(`[chat] using the built-in chat: ${err.message}`);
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
