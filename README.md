# Northern Trails

A website and owner dashboard for a small tour operator in northern Pakistan (Hunza, Skardu, Swat, Neelum, Naran and more).
Visitors browse trips, ask questions in a chat assistant and send booking requests. The owner approves them from a dashboard,
and the system keeps seat counts correct so a departure can never be oversold.

Built as a university Web Technologies project by two students with the MERN stack
(MongoDB, Express, React, Node). The same code can serve more than one business: every record carries a `businessId`.

## What it does today

**Visitors**
- Home page, contact page with a booking-request form, FAQ page with search
- Booking request form with a live price per person (changes with group size) and the departure dates with seats left
- Notice banner for road and weather news, floating WhatsApp button
- Chat assistant that answers from the owner's FAQs and the real trip list (rule-based for now, see "Next")

**Owner dashboard** (`/admin`)
- Log in, overview numbers (new requests, seats sold, top trips)
- Booking requests: Approve, Decline, Mark contacted, WhatsApp link. Approving takes seats, un-approving gives them back
- Notice banner editor and FAQ editor (the FAQ editor also feeds the chat assistant)
- Photo uploader for the trip forms

**Behind the scenes**
- Passwords stored hashed (bcrypt), login tokens (JWT) for the admin API, role field (`admin` or `owner`)
- The server recalculates every price itself and never trusts the browser's number
- Seat changes are atomic in the database, so two people approving at the same moment cannot oversell
- Rate limits on login, public forms and chat; validation on every input; a hidden spam-trap field on the forms
- Image uploads are checked by their real contents (not the file name), limited to 5 MB and stored under random names
- Email to the owner on every new request (switches on when the email settings below are filled in)

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React (Vite), Bootstrap 5, React Router, Axios |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose (MongoDB Atlas in development) |
| Other | bcryptjs, jsonwebtoken, multer, nodemailer, express-rate-limit |

## Run it on your computer

You need **Node.js 20 or newer** and a free MongoDB Atlas database.

**1. Server**
```
cd server
npm install
```
Copy `.env.example` to `.env` and fill it in (see the table below). Then load the sample data and start:
```
npm run seed
npm run dev
```
The server runs at http://localhost:5000. Check http://localhost:5000/api/health.

**2. Website** (a second terminal)
```
cd client
npm install
npm run dev
```
Open http://localhost:5173. The owner dashboard is at http://localhost:5173/admin.

**Demo logins** (created by `npm run seed`, change them before putting the site online)

| Role | Email | Password |
|---|---|---|
| Admin | admin@northerntrails.pk | admin123 |
| Owner | owner@northerntrails.pk | owner123 |

`npm run seed` wipes and reloads the sample data (9 trips, departures, reviews, FAQs, sample requests). Run it again any time to reset.

### Settings (`server/.env`, never committed)

| Name | What it is |
|---|---|
| `PORT` | Server port, `5000` |
| `MONGO_URI` | Your MongoDB connection string, ending in the database name |
| `JWT_SECRET` | A long random text used to sign login tokens |
| `CLIENT_URL` | The website's address, `http://localhost:5173` |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail address and a Gmail *app password* (optional) |
| `OWNER_EMAIL` | Where new-request emails are sent (optional) |

Without the three email settings the site works normally and the server just prints "email skipped".

## Project layout

```
client/src/
  admin/                     dashboard shell: login, layout, route guard, DataTable, StatCard, ImageUploader
  components/common/         shared pieces: Navbar, Footer, states (design system)
  styles/                    tokens.css (all colours, fonts, spacing), animations.css
  features/bookings/         request form, contact page, requests manager, overview
  features/content/          notice banner, WhatsApp button, chat widget, FAQ page and editors
  features/trips/            trips, destinations, gallery, reviews
  services/                  API helpers (login, uploads)
server/
  models/                    one Mongoose model per collection
  features/auth|bookings|content|uploads/   routes and controllers
  middleware/                login check, rate limits, error handling
  utils/                     response format, price formula, email, businessId helper
  seed.js, data/             sample data
  scripts/isolationDemo.mjs  live demo of data isolation
docs/                        SHARED.md (the contract between the two developers), DESIGN_BRIEF.md
```

## API at a glance

Every reply is `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`.

| Endpoint | Who | What |
|---|---|---|
| `POST /api/auth/login`, `GET /api/auth/me` | anyone / logged in | Log in, who am I |
| `GET /api/faqs`, `/notice`, `/settings`, `/team` | anyone | Public content |
| `POST /api/chat` | anyone | Chat assistant reply |
| `POST /api/trip-requests` | anyone (rate limited) | Send a booking request |
| `GET /api/admin/trip-requests`, `PATCH /api/admin/trip-requests/:id/status` | logged in | List, approve, decline |
| `GET /api/admin/stats` | logged in | Dashboard numbers |
| `PUT /api/admin/notice` | logged in | Edit the notice banner |
| `GET, POST, PUT, DELETE /api/admin/knowledge` | logged in | FAQ editor |
| `POST /api/admin/upload` | logged in | Upload one image, returns its path |

Trips, departures, reviews, destinations and gallery routes belong to the trips feature (see `docs/SHARED.md`).

## Show that businesses are kept apart

Every query filters by `businessId`, so one business can never read or change another's data. To prove it live:
```
cd server
node scripts/isolationDemo.mjs
```
It creates a second temporary business, tries to read, edit and delete the first business's data, checks that every attempt is refused
and that nothing changed, then deletes what it created. Run it on your development database, not a live one.

## Next steps

- **AI assistant (final):** the chat assistant lives in one function, `answer(message)` in `server/features/content/chat.js`.
  It is rule-based today. A language model with semantic search over the FAQ entries can replace the inside of that function
  without touching the chat widget or the API.
- Owner settings and team editors, an Urdu language switch, and online deployment.
- Uploaded photos are saved on the server's disk. For a real deployment they should move to cloud storage.
- WhatsApp, SMS and social channels need API access that is not set up yet.

## Team

Person 1: design system, public site and trips. Person 2: backend base, bookings, content, admin shell.
