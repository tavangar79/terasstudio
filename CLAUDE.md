# Yalda Reservation Bot

Instagram DM bot + admin panel for a 2-night Yalda event.
A customer sends a keyword (one per night, e.g. `yalda1`) by direct or story reply → follow check → event text → name → people count → price + card number → receipt image → an admin approves it in the panel → the bot sends a QR ticket → door staff scan the QR and check people in (some may arrive later).

Instagram is reached through **boxapi.ir** (webhook in, REST out). Docs: https://boxapi.ir/docs/instagram/#dm

## Golden rules
- **Keep it simple.** The owner reads this code. Plain JavaScript (ESM), no TypeScript, no extra layers, short files, and a comment on anything non-obvious.
- **No automated tests.** The owner asked for none. Check work by hand: fake mode + `npm run fake` + clicking through the panel.
- **Commit and push after each finished step** to `origin main` (`git@github.com:tavangar79/terasstudio.git`). End commit messages with the Co-Authored-By line.
- Bot texts are **Persian** and live in `api/src/bot/texts.js`. Admins can override them in the panel (Settings). Code comments are in English.
- All boxapi knowledge stays in `api/src/boxapi/` (`client.js` sends, `parse.js` reads webhooks). No other file should know boxapi JSON shapes.

## Stack
| Part | Tech |
|---|---|
| API | Node 24, Express 5, Mongoose 9, jsonwebtoken + bcryptjs, `qrcode` |
| Panel | React 19 + Vite 8, Ant Design 6 (RTL, `fa_IR`), React Router 8, `html5-qrcode` |
| DB | MongoDB 7 |
| Files | Receipt images are saved to **disk** in `UPLOAD_DIR` (Docker volume `receipts`), not in Mongo |
| Hosting | local `docker compose`, production on Hamravesh (mongo + api + web/nginx apps) |

## Layout
```
api/src/
  index.js            Express app: mounts all routes, starts background job
  config.js           every env variable (read only here)
  boxapi/client.js    sendText, sendButtons, sendImage, uploadImage, checkFollow, requestProfile (+ fake mode)
  boxapi/parse.js     webhook JSON -> { kind: text|image|button|follow|profile|other|ignore, senderId, ... }
  bot/flow.js         the conversation state machine (switch on reservation.status)
  bot/actions.js      approve (QR + send) / reject / resend ticket
  bot/texts.js        default Persian messages, text(key, vars)
  jobs/expireHolds.js every minute: expire WAIT_RECEIPT holds, un-stick CHECK_FOLLOW after 2 min
  models/             Night, Settings (single doc), Customer, Reservation, User, WebhookEvent
  routes/             webhook, auth, reservations, nights, settings, users, stats, files, checkin
  scripts/            seed.js, createAdmin.js, fakeWebhook.js
web/src/
  App.jsx             routes + side menu (role based)
  api.js auth.jsx utils.js
  pages/              Login Dashboard Receipts Reservations ReservationDetail Nights Settings Users
                      DoorScan DoorTonight Ticket(/t/:token)
```

## Reservation status = conversation step
`CHECK_FOLLOW → (WAIT_FOLLOW) → WAIT_NAME → WAIT_COUNT → WAIT_RECEIPT → PENDING_APPROVAL → APPROVED`
plus the end states `CANCELLED` (admin rejected, or the customer restarted with a keyword) and `EXPIRED` (no receipt within `holdHours`).
- Seats are counted from `WAIT_RECEIPT + PENDING_APPROVAL + APPROVED` (`HOLDING_STATUSES`).
- `customer.currentReservation` points to the reservation being filled. It is cleared once the receipt arrives, so later DMs are normal DMs and the bot stays silent.
- A keyword always starts a new reservation. Random DMs from customers with no active flow are ignored.

## Check-in rules
- The QR holds `PUBLIC_URL/t/<qrToken>` (24 random chars).
- `GET /api/tickets/:token` returns a small summary to anonymous users and the full data to admin/door users.
- The check-in is one atomic `findOneAndUpdate` with `$expr: arrivedCount + n <= peopleCount`. Never replace it with read-then-write: that atomic check is what stops copied QR codes from letting extra people in.

## Commands
```bash
docker compose up --build                     # mongo + api(:4000) + web(:8080)
docker compose exec api node src/scripts/seed.js
docker compose exec api node src/scripts/createAdmin.js admin 123456 admin

# without Docker (needs a local mongo):
cd api && npm install && npm run dev          # reads ../.env
cd web && npm install && npm run dev          # http://localhost:5173 (proxies /api to :4000)
cd api && npm run fake -- text 111 yalda1     # simulate a DM (see the skill simulate-webhook)
cd api && npm run fake-data -- --reset       # fill LOCAL db with fake reservations (never on production)
```

## Library gotchas (versions are newer than most training data)
- **React Router 8:** import from `react-router`. `react-router-dom` no longer exists.
- **Ant Design 6:** `Alert title=` (not `message`), `Space orientation=` (not `direction`), `Modal destroyOnHidden`, `mask={{closable}}`, Statistic `styles.content`. Don't use `List` (deprecated). Use `App.useApp()` for `message`.
- **Mongoose 9:** pre-hooks get no `next()` (use async functions). Update pipelines are off by default. Use `{ returnDocument: 'after' }`.
- **Express 5:** async errors reach the error handler automatically. Wildcard routes need named params.
- Check current docs with Context7 before using a new API of these libraries.

## Unknowns about boxapi (verify with real traffic)
The webhook shapes for a button click (postback) and the `action.follow_status` result, and the field that holds the upload URL, are **not documented**. `parse.js` tries several field names. After a real test, look at the raw JSON in the `webhookevents` collection and adjust only `parse.js` / `client.js`.
