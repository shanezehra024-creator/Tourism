# WhatsApp with WAHA: setup on Windows

WAHA ("WhatsApp HTTP API") links a WhatsApp number to the website, the same way WhatsApp Web does on a computer.
Once it is set up:

- **You (the owner) get a WhatsApp message** for every new booking request, with a one-tap link to the customer.
- **Customers get a WhatsApp message** when you approve or decline their request in the admin panel.
- **Customers can message your WhatsApp number and our chatbot answers** (English, Urdu, Roman Urdu).
  When it can't answer, or the customer asks for a person (or sends a voice note or picture), it tells them the team
  will reply, sends you an alert on WhatsApp, and stays quiet in that chat so you can reply yourself.

If you leave the WhatsApp lines in `.env` empty, nothing changes and the site works as before.

> **Important: use a separate number.** WAHA is not an official WhatsApp product. WhatsApp can block numbers that
> behave like bots, especially new numbers or numbers that message many strangers. Use a spare SIM (a WhatsApp
> Business number is fine), not your personal number. Keep messages to customers who contacted you first, which is
> what this setup does. For a large business, the official WhatsApp Business API is the safer long-term option.

You need: the spare phone number with WhatsApp installed on a phone, and about 20 minutes.

## Step 1: Install Docker Desktop (once)

1. Open PowerShell and run:
   `winget install --id Docker.DockerDesktop`
   (or download it from https://www.docker.com/products/docker-desktop/ and install it).
2. Restart the PC if it asks. Open **Docker Desktop** from the Start menu and wait until it says **Engine running**.
   If it asks to install or update WSL, say yes and follow its prompt.

## Step 2: Make two random passwords

In PowerShell, run this twice and copy each result somewhere safe:
```
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```
- The first one is your **API key** (the website uses it to talk to WAHA).
- The second one is your **webhook key** (WAHA uses it when it passes messages to the website).

## Step 3: Start WAHA

1. Open the project folder, then the `waha` folder.
2. Copy `waha.env.example` and rename the copy to `waha.env`. Open it in Notepad and fill in:
   - `WAHA_API_KEY=` your API key from step 2
   - `WAHA_DASHBOARD_PASSWORD=` a password for the WAHA dashboard
   - In `WHATSAPP_HOOK_URL`, replace `paste-your-webhook-key` at the end with your webhook key from step 2
3. In PowerShell, go to that folder and start WAHA:
   ```
   cd C:\path\to\the\project\waha
   docker compose up -d
   ```
   The first time it downloads WAHA, which takes a few minutes. After that it starts by itself whenever Docker Desktop runs.

## Step 4: Link your WhatsApp number (scan the QR code)

1. Open http://localhost:3000/dashboard and log in with `admin` and your dashboard password.
   If it asks for an API key, paste your API key from step 2.
2. You will see a session called **default**. If its status is **SCAN_QR_CODE**, click the QR/camera icon next to it.
   (If there is no session, click **Start New**, name it `default`, and start it.)
3. On the phone with the spare number, open WhatsApp > **Settings** (or the three dots) > **Linked devices** > **Link a device**,
   and scan the QR code on the screen.
4. After a few seconds the status changes to **WORKING**. That's it. Keep the phone charged and online now and then.

## Step 5: Tell the website about WAHA

Open `server\.env` in Notepad and add these lines at the bottom:
```
WAHA_URL=http://localhost:3000
WAHA_API_KEY=your-api-key-from-step-2
WAHA_WEBHOOK_KEY=your-webhook-key-from-step-2
WHATSAPP_OWNER_NUMBER=03001234567
```
`WHATSAPP_OWNER_NUMBER` is **your own** phone, where you want the alerts. It must be a different number from the WAHA number.
Then restart the server: in its window press `Ctrl + C`, then run `npm run dev` again.

## How to tell it works

1. **Connected:** open http://localhost:5000/api/whatsapp/status. You should see `"connected": true` and `"status": "WORKING"`.
   - `"enabled": false` means the `.env` lines are missing, or the server was not restarted.
   - `"WAHA_NOT_REACHABLE"` means nothing answered at `WAHA_URL`. Check that http://localhost:3000/dashboard opens in your browser.
     If it doesn't, Docker Desktop or WAHA is not running (step 3); `docker ps` in PowerShell should list `northern-trails-waha`.
     If the dashboard does open, change `WAHA_URL` to `http://127.0.0.1:3000` in `server\.env` and restart the server.
     The `problem` line on the page shows the exact error.
   - `"WAHA_WRONG_API_KEY"` means WAHA answered but the API key differs between `waha\waha.env` and `server\.env`.
     After fixing `waha.env`, run `docker compose up -d --force-recreate` in the `waha` folder.
   - `"WAHA_SESSION_MISSING"` means WAHA has no session called `default` yet. Start one in the dashboard (step 4).
   - `"SCAN_QR_CODE"` means the phone is not linked yet (step 4).
2. **Owner alert:** on the website, send a booking request. Within a few seconds your own phone gets a WhatsApp from the WAHA number.
3. **Customer message:** in the admin panel, approve that request. The phone number on the request gets a WhatsApp saying it is approved.
   Use your own phone number in the test request so you see it. Declined requests get a polite "we can't confirm" message;
   "contacted" sends nothing.
4. **Chatbot:** from a third phone (a friend or family member, not the owner number, which the bot ignores), send
   "How much is the Hunza trip?" to the WAHA number. The bot should answer in a few seconds.
   Then send "I want to talk to a human". The bot says the team will reply, and your phone gets an alert.
   The server window shows lines like `[whatsapp] answered` or `[whatsapp] handoff`.

## How it behaves

- After a handoff, the bot stays quiet in that chat for 12 hours (change with `WHATSAPP_HANDOFF_HOURS`).
- If you or your team reply to a customer from the WAHA phone (or WhatsApp Web on it), the bot also steps back in that chat for 12 hours.
- Group chats, channels and status updates are ignored.
- Questions the bot couldn't answer go to the FAQ suggestion list in the admin panel, the same as the site chat.
- If WAHA is off or broken, bookings and the admin panel keep working. The server just logs one line.
- Restarting the server forgets which chats were handed off, so the bot may answer in those chats again.

Switches in `server\.env` (restart the server after a change):
```
WHATSAPP_NOTIFY_CUSTOMERS=off   # don't message customers about approved/declined
WHATSAPP_BOT=off                # don't answer incoming WhatsApp messages
```
To switch WhatsApp off completely, empty `WAHA_URL` and restart. To stop WAHA itself: `docker compose down` in the `waha` folder.

If you also use the n8n automations: workflow 3 still emails customers who gave an email, which is fine alongside WhatsApp.
Its "SMS" node should stay off. Its Chatwoot note "customer has no email, so they were not told" is no longer true when WhatsApp is on.

## When the site goes online

WAHA must run on a computer that is always on and that the live server can reach: usually the same server as the website
(Docker), or a small VPS. Then:
- in `server/.env` on the live server, set `WAHA_URL` to WAHA's address there (for example `http://localhost:3000` if it's the same machine);
- in `waha.env`, set `WHATSAPP_HOOK_URL` to `https://YOUR-SITE/api/whatsapp/webhook?key=YOUR-WEBHOOK-KEY`, then `docker compose up -d` again;
- scan the QR code once more on that server's dashboard.
Don't open port 3000 to the whole internet without the API key and dashboard password set.

## Optional: WhatsApp inside Chatwoot

If you use Chatwoot (docs/CHATWOOT_SETUP.md) and want WhatsApp chats in the same Chatwoot inbox, WAHA has its own
Chatwoot app (https://waha.devlike.pro/docs/apps/chatwoot/). It needs extra pieces (Redis), so it's a later step.
If you do that, attach our Chatwoot bot to that inbox and set `WHATSAPP_BOT=off` here, so customers don't get two answers.
