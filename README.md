# 🍉 Yalda Reservation Bot

An Instagram DM bot (through [boxapi.ir](https://boxapi.ir/docs/instagram/#dm)) and an admin panel for booking tables on the two Yalda nights.

```
Customer: "yalda1" (DM or story reply)
Bot:      follow check → event info → "your name?" → "how many people?"
Bot:      "7 × 1,200,000 = 8,400,000 Toman, card 6037-…"
Customer: sends receipt image
Admin:    approves it in the panel → the bot sends a QR ticket
Door:     scan QR → "Reserved 7 · Arrived 4 · Remaining 3" → check in the people entering now
```

- **api/**: Node.js + Express + MongoDB (the bot, the webhook and the REST API)
- **web/**: React + Tailwind + shadcn/ui admin panel "terasstudio" (Persian, RTL) served by nginx, which also forwards `/api` and `/webhook` to the api

## Run locally with Docker

```bash
cp api/.env.example api/.env    # keep BOXAPI_FAKE=true for the first try
docker compose up --build -d
docker compose exec api node src/scripts/seed.js                          # creates the 2 nights
docker compose exec api node src/scripts/createAdmin.js admin 123456 admin
docker compose exec api node src/scripts/createAdmin.js door1 123456 door
```
Open http://localhost:8080 and log in.

Want to see the panel full of data? Add fake customers and reservations, covering every step, with fake receipt images:
```bash
docker compose exec api node src/scripts/fakeData.js --reset   # --reset deletes old reservations first
```
⚠️ Only for local testing. Never run it on the real database.

Try the bot without Instagram (the bot's answers show up in `docker compose logs -f api`):
```bash
docker compose exec api node src/scripts/fakeWebhook.js text 111 yalda1
docker compose exec api node src/scripts/fakeWebhook.js follow 111 true
docker compose exec api node src/scripts/fakeWebhook.js text 111 "Ali Rezaei"
docker compose exec api node src/scripts/fakeWebhook.js text 111 4
docker compose exec api node src/scripts/fakeWebhook.js image 111
```
Then go to **Receipts** in the panel and approve. The api log prints the ticket link (`/t/...`).

## Run without Docker (for development)
```bash
docker run -d --name yalda-mongo -p 27017:27017 mongo:7
cp api/.env.example api/.env    # set MONGO_URL=mongodb://localhost:27017/yalda
cd api && npm install && npm run seed && npm run create-admin -- admin 123456 admin && npm run dev
cd web && npm install && npm run dev     # http://localhost:5173
cd api && npm run fake -- text 111 yalda1
```

## Environment variables (`api/.env`, only the api needs it)
| Name | What |
|---|---|
| `MONGO_URL` | MongoDB connection string |
| `JWT_SECRET` | long random string (for login cookies) |
| `PUBLIC_URL` | public address of the site, e.g. `https://yalda.example.com` (it goes inside the QR) |
| `UPLOAD_DIR` | folder for receipt images (Docker: `/app/uploads`, kept in a volume) |
| `BOXAPI_API_KEY` | token from the boxapi panel → API settings |
| `BOXAPI_ACCOUNT_ID` | UUID of the Instagram page in boxapi |
| `BOXAPI_PAGE_USERNAME` | Instagram username of the page (needed to upload the QR image) |
| `BOXAPI_WEBHOOK_SECRET` | optional, the "Webhook Secret" from the boxapi panel |
| `BOXAPI_FAKE` | `true` = don't send anything, print it instead |

## Deploy on Hamravesh
Create 3 apps in the same project:

1. **MongoDB** (database app). Note its internal address, e.g. `mongodb://<mongo-app>:27017/yalda`.
2. **api**: Docker app from this git repo, build context `api/`.
   - Port `4000`.
   - Env vars from the table above, with `BOXAPI_FAKE=false` and `UPLOAD_DIR=/app/uploads`.
   - **Add a persistent disk mounted at `/app/uploads`.** Otherwise receipt images are lost on every deploy.
3. **web**: Docker app from this repo, build context `web/`.
   - Port `80`.
   - Env `API_URL=http://<api-app-internal-address>:4000`.
   - Attach your domain and turn on HTTPS. HTTPS is required: the phone camera (QR scanner) and the boxapi webhook only work over https.

Then:
- `PUBLIC_URL` on the api must be the web domain (`https://yalda.example.com`).
- Run the seed and createAdmin scripts once in the api app's console.
- In the boxapi panel set the webhook to `https://yalda.example.com/webhook/boxapi`.

## First real test checklist
1. Send `yalda1` from a test Instagram account.
2. In Mongo, look at `db.webhookevents.find().sort({createdAt:-1})`. boxapi doesn't document the JSON of a button click or the follow result, so confirm the parser (`api/src/boxapi/parse.js`) reads them correctly.
3. Approve a test receipt and check that the QR image arrives in Instagram.
4. Scan the QR at `/door/scan` with a phone logged in as a door user.

## At the door
- Log every door phone in once with a **door** user (they can only scan and check in).
- `/door/scan`: the camera scanner. `/door/tonight`: the list of tonight's guests with search, for when a QR doesn't work.
- A ticket can never let in more people than it was booked for. A copied QR shows a red **"already used"** screen once everyone has entered.
- A ticket for the other night shows a warning. Admins can undo a wrong check-in.
