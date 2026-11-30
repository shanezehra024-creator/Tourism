import { useEffect, useState } from "react";
import { getSettings } from "./contentApi.js";

// One shared request for the business settings (phone, WhatsApp number...), no matter how many
// components ask for it. Returns {} until loaded, and stays {} if the server is unreachable.
let cached = null;

// Call after saving new settings so the next page that asks gets the fresh values.
export function clearSettingsCache() {
  cached = null;
}

export function useSettings() {
  const [settings, setSettings] = useState({});
  useEffect(() => {
    let isMounted = true;
    cached ??= getSettings().catch(() => ({}));
    cached.then((s) => isMounted && setSettings(s));
    return () => { isMounted = false; };
  }, []);
  return settings;
}
