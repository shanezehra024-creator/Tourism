# n8n automations for Northern Trails

The website stays the boss: it only **tells n8n that something happened** (a webhook) and lets n8n **read numbers back**
with a read-only key. n8n builds the alerts, emails and the AI summary, and team alerts land in **Chatwoot** (the same inbox as your website chats). If n8n is off, the site works exactly as before.

| File | When | What happens |
|---|---|---|
| `01-new-request-owner-alert.json` | `request.created` | Owner gets a Chatwoot alert with the details and a one-tap WhatsApp link (email node included, switched off) |
| `02-pending-request-reminder.json` | every hour | Requests still **pending** after 2 hours get a reminder, until someone approves, declines or marks them contacted. Silent 22:00 to 08:00 |
| `03-status-change-customer-message.json` | `request.status_changed` | Approved / declined: the customer gets an email. No email on file: the owner gets the WhatsApp link instead. WhatsApp to the customer is sent by the server via WAHA (see `docs/WHATSAPP_WAHA_SETUP.md`); SMS node ready but off |
| `04-daily-ai-summary.json` | 8:00 every morning | Reads `/api/automation/summary`, Gemini writes a short note, sent to Chatwoot. If the AI fails, the plain numbers are sent |
| `05-chat-handoff-faq-suggestion.json` | `chat.handoff` + 19:00 daily | Each unanswered chatbot question is saved on the server (repeats are counted) and the owner is pinged. Evening list of all open ones. Owner approves → it becomes a FAQ entry |
| `08-optional-low-seats-alert.json` | `departure.low_seats` | 3 or fewer seats left → owner alert in Chatwoot |
| `09-optional-new-review-alert.json` | `review.created` | New review → owner approves it |

Times are Pakistan time (each workflow has timezone `Asia/Karachi`).

## 1. Server `.env` (add these lines to `server/.env`, never commit it)
```
N8N_WEBHOOK_URL=http://localhost:5678/webhook/northern-trails
N8N_SECRET=paste-a-long-random-text-here
N8N_SERVICE_TOKEN=paste-another-long-random-text-here-at-least-32-chars
N8N_BUSINESS_ID=main
N8N_TIMEOUT_MS=3000
LOW_SEATS_THRESHOLD=3
BUSINESS_HOURS=9-21
```
Make the two random texts with:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Leave `N8N_WEBHOOK_URL` empty and nothing is sent. Leave `N8N_SERVICE_TOKEN` empty and `/api/automation/*` stays closed (503).

## 2. Start n8n on the laptop
```
npx n8n
```
Open http://localhost:5678 and make the owner account (local only). Docker works too:
`docker run -it --rm -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n`
(with Docker, set `apiBaseUrl` in the Config nodes to `http://host.docker.internal:5000`).

## 3. Credentials (n8n → Credentials → Add)
| Name | Type | Fields |
|---|---|---|
| Northern Trails webhook secret | Header Auth | Name `x-n8n-secret`, Value = `N8N_SECRET` |
| Northern Trails API key | Header Auth | Name `Authorization`, Value = `Bearer ` + `N8N_SERVICE_TOKEN` |
| Gemini API key | Header Auth | Name `x-goog-api-key`, Value = free key from https://aistudio.google.com |
| Gmail SMTP | SMTP | `smtp.gmail.com`, port 465, SSL on, your Gmail + a Gmail **app password** |

Team alerts go to **Chatwoot**, not Telegram. The "Send to Chatwoot" nodes call the website server
(`POST /api/automation/notify-team`) with the same **Northern Trails API key** credential, and the server puts each alert
in Chatwoot as a new conversation in a **Website alerts** inbox, assigned to you. Add to `server/.env`:
```
CHATWOOT_BASE_URL=https://app.chatwoot.com
CHATWOOT_API_TOKEN=your Access Token from Chatwoot > avatar (bottom left) > Profile settings
```
The inbox and a "Northern Trails website" contact are made on the first alert. Full steps: `docs/CHATWOOT_SETUP.md`, Part 3.

## 4. Import
Workflows → **Import from file** → pick each JSON. In each workflow:
1. Open the **Config** node and fill in `ownerEmail`, `fromEmail`, and `apiBaseUrl` (`http://host.docker.internal:5000` when n8n runs in Docker) (and `geminiModel` in workflow 4 if you want another model).
2. Click every node with a red warning and pick the credential from the table above (the **Send to Chatwoot** nodes use **Northern Trails API key**).
3. Save and switch it **Active**.

Webhook addresses (the server builds them from `N8N_WEBHOOK_URL` + the event name with dots turned into dashes):
`.../northern-trails/request-created`, `request-status-changed`, `chat-handoff`, `chat-after-hours`, `review-created`, `departure-low-seats`.

## 5. Quick test without the website
```
curl -X POST http://localhost:5678/webhook/northern-trails/chat-handoff -H "Content-Type: application/json" -H "x-n8n-secret: YOUR_SECRET" -d "{\"event\":\"chat.handoff\",\"data\":{\"question\":\"Do you allow pets?\",\"timesAsked\":1,\"adminUrl\":\"http://localhost:5173/admin\"}}"
```
A wrong secret gets a 403 from n8n. Read API check:
```
curl http://localhost:5000/api/automation/summary -H "Authorization: Bearer YOUR_SERVICE_TOKEN"
```
Chatwoot alert check (a test alert should appear in Chatwoot's **Website alerts** inbox):
```
curl -X POST http://localhost:5000/api/automation/notify-team -H "Authorization: Bearer YOUR_SERVICE_TOKEN" -H "Content-Type: application/json" -d "{\"text\":\"Test alert from Northern Trails\"}"
```

## Notes
- n8n only ever gets a **read-only** key (its one POST, `/notify-team`, only delivers a message to Chatwoot and changes no data); approving FAQ suggestions, requests and reviews stays in the admin panel with the normal login.
- The AI in workflow 4 only rewrites numbers the server gave it; the prompt forbids inventing anything.
- `chat.after_hours` events are already sent by the server; the morning digest for them (optional item 6) is not built yet.
