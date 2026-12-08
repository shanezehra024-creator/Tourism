# Where the events come from (already wired on branch ai-phase)

For reference: these are the one-line calls the branch added. Nothing to paste by hand.
Every hook is fire-and-forget: **no `await`**, it can never break or slow the reply.

## server/index.js
```js
import automationRoutes from "./features/automation/routes.js";   // with the other imports
app.use("/api", automationRoutes);                                // with the other app.use("/api", ...) lines, BEFORE notFound
```

## Booking request saved — `server/features/bookings/` (the `POST /api/trip-requests` handler)
```js
import { onRequestCreated } from "../automation/hooks.js";
// right after the request is created (where the owner email is sent):
onRequestCreated(request);
```

## Status changed — the `PATCH /api/admin/trip-requests/:id/status` handler
```js
import { onRequestStatusChanged, onSeatsChanged } from "../automation/hooks.js";
// keep the old status before changing it:   const previousStatus = request.status;
// after the change is saved:
onRequestStatusChanged(updatedRequest, previousStatus);
// after the atomic seat update on approval, if you have the updated departure document:
onSeatsChanged(updatedDeparture, updatedDeparture.seatsLeft + updatedRequest.groupSize);
```

## Chatbot — `POST /api/chat` (`server/features/content/`)
```js
import { onChatMessage } from "../automation/hooks.js";
// after answer(message) runs. answered = false when the bot fell back to "I don't know, contact us":
onChatMessage({ question: message, answered: !isFallbackReply, businessId: "main", channel: "web" });
```
This saves the question to **FAQ suggestions**, sends `chat.handoff` and, at night, `chat.after_hours`.

## Review submitted — `server/features/trips/controller.js` `createReview` (Person 1's file: one line added, tell Person 1)
```js
import { onReviewCreated } from "../automation/hooks.js";
onReviewCreated(review);
```

## New API
| Endpoint | Who | What |
|---|---|---|
| `GET /api/automation/requests?status=pending&olderThanMinutes=120` | n8n key | Requests waiting, with WhatsApp links |
| `GET /api/automation/summary?hours=24` | n8n key | Numbers for the daily summary |
| `GET /api/automation/faq-suggestions?status=new` | n8n key | Open FAQ suggestions |
| `GET /api/admin/faq-suggestions` | admin login | The list for the admin page |
| `POST /api/admin/faq-suggestions/:id/approve` `{ answer, question?, category? }` | admin login | Turns it into a FAQ entry |
| `POST /api/admin/faq-suggestions/:id/dismiss` | admin login | Hide it |

New model: `FaqSuggestion` (new collection, no existing model was changed).

## Tests
`npm test` in `server` (no new packages needed):
```
npm test
```
The 12 no-database tests run straight away. The 9 database tests are skipped unless you point them at a **separate** database
whose name contains `test` (they wipe that database at the end and refuse any other name):
```
set "MONGO_URI_TEST=mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/northern_trails_test?retryWrites=true&w=majority"
npm test
```
