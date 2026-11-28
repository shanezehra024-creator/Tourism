import { useLocation } from "react-router-dom";
import { useSettings } from "../useSettings.js";
import "../content.css";

// Floating WhatsApp button. No props: it reads the owner's number from the settings.
// Shows nothing if no number is set, and never on admin pages.
export default function WhatsAppFloat() {
  const isAdmin = useLocation().pathname.startsWith("/admin");
  const { whatsapp } = useSettings();
  if (isAdmin || !whatsapp) return null;

  const text = encodeURIComponent("Hello! I would like to ask about a trip.");
  return (
    <a className="whatsapp-float anim-pulse" href={`https://wa.me/${whatsapp}?text=${text}`}
      target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.2 14.8l-.3-.2-2.4.6.6-2.3-.2-.3A8 8 0 0 1 12 4z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}
