---
name: simulate-webhook
description: Try the Instagram bot locally without Instagram - run the API in fake mode and send fake boxapi webhooks (text, story reply, image, button click, follow result, profile) with npm run fake. Use to check any change to the bot flow by hand.
---

# Try the bot locally (no Instagram needed)

1. Start Mongo + API in fake mode (boxapi calls are **printed**, not sent):
   ```bash
   docker run -d --name yalda-mongo -p 27017:27017 mongo:7     # once
   cp api/.env.example api/.env    # keep BOXAPI_FAKE=true and set MONGO_URL=mongodb://localhost:27017/yalda
   cd api && npm install && npm run seed && npm run create-admin -- admin admin123 admin
   npm run dev             # watch this console: every bot answer appears as "📤 [FAKE boxapi]"
   ```
2. In a second terminal (`cd api`), play the customer (user id `111`):
   ```bash
   npm run fake -- story  111 yalda1            # keyword as a story reply -> bot asks boxapi for follow status
   npm run fake -- follow 111 false             # boxapi: not following -> bot sends the "I followed" button
   npm run fake -- button 111 CHECK_FOLLOW      # customer taps the button -> follow check again
   npm run fake -- follow 111 true              # boxapi: following -> event text + "your name?"
   npm run fake -- text   111 "Ali Rezaei"      # -> "how many people?"
   npm run fake -- text   111 ۷                 # Persian digits work -> price + card number
   npm run fake -- text   111 hello             # -> "please send the receipt IMAGE"
   npm run fake -- image  111                    # -> receipt saved in api/uploads, "waiting for approval"
   npm run fake -- profile 111 ali_r            # boxapi: username of 111 is ali_r
   ```
3. Open the panel (`cd web && npm run dev` → http://localhost:5173), go to **Receipts** and approve. The API console shows the QR upload + `send_image` and prints the ticket link `🎟️ ticket YL-…: http://.../t/<token>`.
4. Open that link logged out (customer view) and logged in as door staff (check-in). Try checking in more people than reserved: it must be refused.

Notes:
- `API_URL` changes the target (default `http://localhost:4000`). Through Docker/nginx use `API_URL=http://localhost:8080`.
- If `BOXAPI_WEBHOOK_SECRET` is set, `fakeWebhook.js` signs the request the same way boxapi does.
- Every webhook is stored in the `webhookevents` collection (`error` is filled if handling crashed).
