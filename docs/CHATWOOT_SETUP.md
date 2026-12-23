# Chatwoot live chat: setup on Windows

Chatwoot gives your team one inbox (website and phone app) to chat with visitors live.
With it switched on, the site shows two buttons: our bot (bottom left) and the Chatwoot live chat (bottom right).
If you leave the Chatwoot lines empty, nothing changes: the site keeps its own chatbot.

There are two parts. Part 1 is enough to start. Part 2 is optional.

- **Part 1:** visitors chat with your team through Chatwoot.
- **Part 2:** our chatbot answers first inside Chatwoot (English, Urdu, Roman Urdu). It passes the chat to your team when it can't answer, or when the visitor asks for a person.

## Part 1: Add the Chatwoot chat bubble (about 10 minutes)

1. Sign up at https://app.chatwoot.com. The free "Hacker" plan covers live chat for 2 agents.
2. In Chatwoot, open **Settings > Inboxes > Add Inbox > Website**.
   - Website name: Northern Trails. Website domain: `localhost:5173` for now, and your real domain later.
   - Add yourself (and a teammate) as agents, then finish.
3. Chatwoot now shows a code snippet. Copy two values from it:
   - `baseUrl`, which is usually `https://app.chatwoot.com`
   - `websiteToken`, a string of letters and numbers
   You can find the snippet again later under **Settings > Inboxes > (your inbox) > Configuration**.
4. Open `server\.env` in Notepad and add these lines at the bottom:
   ```
   CHATWOOT_BASE_URL=https://app.chatwoot.com
   CHATWOOT_WEBSITE_TOKEN=paste-your-website-token-here
   ```
5. Restart the server: in its window press `Ctrl + C`, then run `npm run dev` again.
6. **Check it works:** open http://localhost:5173 and refresh. The Chatwoot bubble should be in the bottom-right corner.
   Send a message. It appears in Chatwoot under **Conversations**, and your reply there shows up on the website.
   If you only see the bot, check the two lines in `.env` and restart the server again.

To switch Chatwoot off, empty those two lines and restart the server.

## Part 2 (optional, paid Chatwoot plan): Let our chatbot answer first

**Chatwoot Cloud's free plan refuses the bot's replies** (the server prints `answered 403`), because API access is for paid plans only.
On the free plan, skip this part and leave the inbox's Bot Configuration empty: our bot already answers in its own button on the site.

**Part 2 only works once Chatwoot can reach your server over the internet.** That means after the site is online,
or while you test on your PC with a free Cloudflare tunnel (step 1).

1. **Only when testing on your PC:** open PowerShell and run
   `winget install --id Cloudflare.cloudflared`
   Then run `cloudflared tunnel --url http://localhost:5000`.
   It prints an address like `https://something-random.trycloudflare.com`. Leave that window open.
   The address changes each time you run it, so you would update the bot URL in step 3.
2. Make up a long random password (for example, 30 letters and numbers). This is your webhook key.
3. In Chatwoot, open **Settings > Bots > Add Bot**.
   - Name: Northern Trails Assistant
   - Webhook URL: `https://YOUR-SERVER-ADDRESS/api/chatwoot/webhook?key=YOUR-WEBHOOK-KEY`
     (use the tunnel address from step 1, or your real site's address)
   - Save, then open the bot and copy its **Access Token**.
4. Open **Settings > Inboxes > (your website inbox) > Bot Configuration**, pick the bot, and click **Save**.
5. Add these lines to `server\.env`, then restart the server:
   ```
   CHATWOOT_BOT_TOKEN=paste-the-bot-access-token
   CHATWOOT_WEBHOOK_KEY=the-same-key-as-in-the-url
   ```
6. **Check it works:** in the website chat bubble, ask "How much is the Hunza trip?". The bot should answer within a few seconds.
   Then ask something it can't know, or type "I want to talk to a human". The bot says it is passing you to the team,
   and the conversation moves to **Open** in Chatwoot, where your team replies.
   The server window shows lines like `[chatwoot] answered` or `[chatwoot] handoff`.

How it behaves:
- New chats start with the bot (Chatwoot shows them as **Pending**). Once a chat is **Open**, the bot stays quiet and your team handles it.
- To give a chat back to the bot, set its status to **Pending** in Chatwoot.
- Questions the bot couldn't answer still go to the FAQ suggestion list and the n8n alerts, the same as with the site's own chat.
- If the bot or the server has a problem, the chat is handed to your team, so no visitor is left waiting.

If Settings > Bots is missing from your Chatwoot plan, skip Part 2. Part 1 still works.

## Part 3: Get the n8n alerts in Chatwoot instead of Telegram

The n8n workflows (new booking request, pending reminder, daily summary, unanswered chatbot questions,
low seats, new review) send their alerts to Chatwoot.

**Free plan (no Access Token):** nothing extra to set up. The two Part 1 lines (`CHATWOOT_BASE_URL` and
`CHATWOOT_WEBSITE_TOKEN`) are enough. Each alert arrives as a new conversation in your **website chat inbox**,
from a visitor called **Northern Trails alerts**.

**Paid plan (optional):** add `CHATWOOT_API_TOKEN=` (Profile settings > Access Token). Alerts then get their own
**Website alerts** inbox, assigned to you.

If Chatwoot can't be reached and WhatsApp (WAHA) is set up, the alert goes to the owner's WhatsApp instead.

1. Make sure `server\.env` has the Part 1 lines, then restart the server.
2. In n8n, import the workflow files from the `automations` folder. In each **Send to Chatwoot** box, pick the
   **Northern Trails API key** credential. In **Config**, set `apiBaseUrl` to `http://host.docker.internal:5000`
   (n8n in Docker). Then Publish.
3. **Check it works:** in PowerShell (put your N8N_SERVICE_TOKEN in place of YOUR_SERVICE_TOKEN):
   ```
   Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/automation/notify-team -Headers @{Authorization="Bearer YOUR_SERVICE_TOKEN"} -ContentType "application/json" -Body '{"text":"Test alert from Northern Trails"}'
   ```
   It answers `to: chatwoot`, and the message appears in Chatwoot from "Northern Trails alerts".
4. For phone alerts, install the Chatwoot app, sign in, and turn on push notifications under
   **Profile settings > Notifications** ("A new conversation is created").
