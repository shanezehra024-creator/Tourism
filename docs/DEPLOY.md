# Putting Northern Trails online

One hosted service runs everything: the API **and** the website. Visitors get a single address, there are no CORS problems,
and you only set up one thing. The database stays on MongoDB Atlas.

I have not checked Render's current free-plan limits, so look at their pricing page before you start.
Free services usually go to sleep after a while without visitors, so the first page load after a quiet period can take about a minute.
That is normal. **Open the site yourself a few minutes before you show anyone.**

## Before you start (check these once)

1. **Both of you have merged into `main` on GitHub** and the site works on your laptops. Deploy `main`, not a personal branch.
2. **`client/src/services/http.js` reads the address from `import.meta.env.VITE_API_URL`.** Open the file and look for that text.
   If it has `localhost:5000` typed in, the hosted site will not work. Tell Person 1 to change it, or paste the file to Claude.
3. `server/package.json` has a `start` script (it should say `"start": "node index.js"`).
4. Person 1's photos exist in `client/public/images/` (the sample data points to `/images/hunza-1.jpg` and friends).

## Step 1: Add three lines to `server/index.js`

At the top, with the other imports:
```js
import { configureForHosting, serveClient } from "./utils/deploy.js";
```
Right after `const app = express();`:
```js
configureForHosting(app);
```
Right after `app.use("/api", notFound);` and **before** `app.use(errorHandler);`:
```js
serveClient(app);
```
On your laptop these do nothing visible. Online they make the server hand out the built website and count visitors correctly.
Run `npm run dev` once to check it still starts, then commit and push to `main`.

## Step 2: A separate database for the live site

Use a **new database name** so the live data never mixes with your testing. In Atlas nothing needs creating: the name in the address is enough.
Take your connection string and change the name before the `?`:
```
mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/northern-trails-prod?retryWrites=true&w=majority
```
In Atlas, **Network Access** must include `0.0.0.0/0` (Render's address changes, so it cannot be one fixed address).

## Step 3: Fill the live database (once, from your laptop)

Open a terminal in the `server` folder. `set` lasts only for this window, and the quotes matter because the address contains `&`:
```
set "MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/northern-trails-prod?retryWrites=true&w=majority"
npm run seed
node scripts/createAdmin.mjs you@example.com "three random words here" admin "Your Name"
node scripts/createAdmin.mjs --remove-demo
```
- The seed loads the sample trips, FAQs and team. It only touches the database named in the address you just set. **Check it says `-prod`.**
- `createAdmin` makes your real login. Use a password of 10+ characters. Words like `password` or `admin123` are refused.
- `--remove-demo` deletes the two demo logins (`admin123` / `owner123`) so nobody can use them on the live site.
  It refuses to run until you have created your own admin.
- Close the terminal afterwards so the address with your password is forgotten.

## Step 4: Create the service on Render

1. Sign in at render.com with GitHub and allow it to see your repository.
2. **New +**, then **Web Service**, then pick your repo.
3. Fill in:

| Field | Value |
|---|---|
| Branch | `main` |
| Root Directory | leave empty |
| Runtime | Node |
| Build Command | `cd client && npm install --include=dev && npm run build && cd ../server && npm install` |
| Start Command | `cd server && npm start` |
| Instance type | Free |

   The `--include=dev` matters: Render skips "dev" packages online, and the website builder (Vite) is one of them.

4. **Environment variables** (add each one):

| Name | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `NODE_ENV` | `production` |
| `MONGO_URI` | the `-prod` address from Step 2 |
| `JWT_SECRET` | a long random text, 30+ characters. The server refuses to start with a short or sample one |
| `VITE_API_URL` | `/api` |
| `EMAIL_USER`, `EMAIL_PASS`, `OWNER_EMAIL` | only when you have a real client's Gmail app password. Leave out for now |

5. Click **Create Web Service**. The first build takes a few minutes. Watch the log. When it says the service is live, open the address Render shows you.

`VITE_API_URL` is read while the website is being **built**. If you change it later, redeploy with **Clear build cache & deploy**.

## Step 5: Check it works (5 minutes)

- [ ] `https://YOUR-SITE.onrender.com/api/health` shows `{"success":true,...}`
- [ ] The home page loads, and refreshing on `/contact` or `/admin` does **not** give "not found"
- [ ] `/admin`: log in with **your** login. The demo `admin123` must now fail
- [ ] Send a test message from `/contact`, then see it under **Booking requests**
- [ ] Approve a request and watch the seat count change
- [ ] Open the site on your phone, on mobile data (not your Wi-Fi), and click through the pages
- [ ] Delete the test requests you made, and any joke notice text

## If something goes wrong

| What you see | Why | Fix |
|---|---|---|
| Build fails: `vite: not found` | Dev packages were skipped | Build command must contain `--include=dev` |
| Build fails with a Node version message | Old Node | Add `NODE_VERSION` = `22` |
| Site loads but every page says it can't reach the server | `VITE_API_URL` missing or hard-coded | Set it to `/api`, then Clear build cache & deploy. Check `http.js` |
| Log says `JWT_SECRET must be a long random text` | Weak or missing secret | Set a 30+ character `JWT_SECRET` |
| Log says it cannot connect to MongoDB | Atlas blocks Render | Add `0.0.0.0/0` under Network Access. Check the password has no `<` `>` |
| Logging in says too many requests | Rate limit (10 tries in 15 minutes) | Wait 15 minutes. Forgot the password? Run `createAdmin` again to reset it |
| Uploaded photos vanish after a while | The free service's disk is temporary | Photos in `client/public/images` are safe. For real use, move uploads to cloud storage |
| Very slow first load | The free service was asleep | Open the site a few minutes before a demo |

## For the final (AI) part later

The AI keys go in as new environment variables on Render, never in the code or on GitHub.
