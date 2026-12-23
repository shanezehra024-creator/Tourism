import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { sendChatMessage } from "../contentApi.js";
import { useSettings } from "../useSettings.js";
import { useChatwoot, openChatwoot } from "../useChatwoot.js";
import "../content.css";

const WELCOME = "Hi! I can help with trips, prices and booking. What would you like to know?";
const CHIPS = ["Tour packages", "How to book?", "Prices"];

// Floating chat bubble + window. No props. Talks to POST /api/chat through sendChatMessage().
// Today the server answers from your FAQs (rule-based); the AI swap happens on the server only.
// This is the BOT, on the left side. If Chatwoot is set up in server/.env, its bubble (chat with a person)
// shows at the same time in the bottom-right corner, and the bot window links to it.
export default function ChatWidget() {
  const isAdmin = useLocation().pathname.startsWith("/admin");
  const { whatsapp } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([{ id: 0, from: "bot", text: WELCOME }]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const nextId = useRef(1);
  const chatMode = useChatwoot(isAdmin);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  if (isAdmin) return null;

  const add = (from, text) => setMessages((m) => [...m, { id: nextId.current++, from, text }]);

  async function send(text) {
    const clean = text.trim();
    if (!clean || isSending) return;
    add("user", clean);
    setDraft("");
    setIsSending(true);
    try {
      const { reply } = await sendChatMessage(clean);
      add("bot", reply);
    } catch (err) {
      add("bot", "Sorry, I could not reach the team just now. Please try again, or message us on WhatsApp.");
    } finally {
      setIsSending(false);
    }
  }

  if (!isOpen) {
    return (
      <button type="button" className="chat-fab" onClick={() => setIsOpen(true)} >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 7V3.5M9 13v1.5M15 13v1.5M2 12.5v3M22 12.5v3" />
          <rect x="5" y="7" width="14" height="12" rx="3" />
        </svg>
        <span>Ask our bot</span>
      </button>
    );
  }

  return (
    <div className="chat-window anim-pop-in" role="dialog" aria-label="Chat with our bot"
      onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}>
      <div className="chat-header">
        <span className="chat-header-title">Ask our bot</span>
        <button type="button" className="chat-close" onClick={() => setIsOpen(false)} aria-label="Close chat">×</button>
      </div>

      <div className="chat-messages" ref={listRef} role="log" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble chat-bubble-${m.from}`}>{m.text}</div>
        ))}
        {messages.length === 1 && (
          <div className="chat-chips">
            {CHIPS.map((c) => (
              <button key={c} type="button" className="chat-chip" onClick={() => send(c)}>{c}</button>
            ))}
          </div>
        )}
        {isSending && (
          <div className="chat-bubble chat-bubble-bot" aria-label="Typing">
            <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
          </div>
        )}
      </div>

      <form className="chat-input-row" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <input ref={inputRef} className="form-control" value={draft} maxLength={500}
          onChange={(e) => setDraft(e.target.value)} placeholder="Type your question..." aria-label="Your message" />
        <button type="submit" className="btn btn-primary" disabled={isSending || !draft.trim()}>Send</button>
      </form>

      {chatMode === "chatwoot" && (
        <div className="chat-footer-link">
          Need a person? <button type="button" className="chat-person-link" onClick={() => { setIsOpen(false); openChatwoot(); }}>Live chat with our team</button>
        </div>
      )}
      {whatsapp && (
        <div className="chat-footer-link">
          Prefer WhatsApp? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">Chat with the team</a>
        </div>
      )}
    </div>
  );
}
