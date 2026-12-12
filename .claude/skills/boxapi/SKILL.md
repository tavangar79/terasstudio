---
name: boxapi
description: Reference for the boxapi.ir Instagram DM API used by this project - auth, webhook envelope and payload shapes (text, image, story reply, postback, follow_status), send_message with buttons, send_image + uploads, follow_status, show_profile, signature check, and which parts are undocumented. Use when touching api/src/boxapi/ or debugging Instagram messages.
---

# boxapi.ir (Instagram DM) reference

Docs (Persian): https://boxapi.ir/docs/instagram/#dm. Code: `api/src/boxapi/client.js` (outgoing) and `api/src/boxapi/parse.js` (incoming).

## Auth and base URL
- Header `X-Api-Key: <token>` (from "تنظیمات API" in the boxapi panel). Call it only from the server.
- Base URL is `https://api.sendbox.chat/api/v1` (`https://boxapi.ir` is only the website: API calls there return a 404 HTML page) → env `BOXAPI_BASE_URL`.
- `account_id` must be the boxapi UUID; the numeric Instagram id gets `422 The account id field must be a valid UUID`.
- Most bodies need `account_id` (UUID of our page) → env `BOXAPI_ACCOUNT_ID`. `client.js` adds it automatically.

## Incoming webhook
Set the URL in the boxapi panel: `https://<domain>/webhook/boxapi` (HTTPS only).
```json
{ "event_id": "client_ig_…", "event_type": "messaging", "account_id": "uuid", "data": { } }
```
- `event_type`: `messaging`, `messaging_postbacks`, `comments`, `mentions`, `action.send_message`, `action.follow_status`, `action.show_profile`.
- Failed deliveries are retried 3 times, 60 s apart → we **dedupe on `event_id`** (unique index on `WebhookEvent.eventId`) and answer 200 right away.
- `data` comes in two shapes: `{ messaging: [ {sender, recipient, message} ] }` **or** `{ sender, recipient, message }` directly. `parse.js` handles both.
- Text: `message.text`. Story reply: `message.text` + `message.reply_to.story { id, url }`.
- Image: `message.attachments[0] = { type: "image", payload: { url } }`. The URL expires, so we download it right away to `UPLOAD_DIR`.
- Echo of our own sends: `message.is_echo` → ignored.
- Signature (when a secret is set in the panel → env `BOXAPI_WEBHOOK_SECRET`): headers `X-BoxApi-Signature: sha256=<hex HMAC of "{timestamp}.{rawBody}">`, `X-BoxApi-Timestamp`, `X-BoxApi-Event-Id`. Reject if the timestamp is more than 300 s off. See `middleware/verifyBoxapi.js`.

## Outgoing (POST, JSON)
| Function | Endpoint | Body |
|---|---|---|
| sendText | `/service/actions/send_message` | `recipient_id, message` |
| sendButtons | `/service/actions/send_message` | + `buttons: [{type:'postback',title,payload} \| {type:'web_url',title,url}]` |
| uploadImage | `/service/uploads` (multipart) | `username` (page username!), `file`, `type` = `image` (category, **not** `image/png`: that gives 422; verified 2026-12-12) |
| sendImage | `/service/actions/send_image` | `recipient_id, images: [{url}]` (1–10, PNG/JPEG ≤ 8 MB, url from the upload) |
| checkFollow | `/service/actions/follow_status` | `customer_id` → **async**, result arrives as webhook `action.follow_status` |
| requestProfile | `/service/actions/show_profile` | `sender_id` → **async**, webhook returns `username, name, profile_pic` |

Rate limits (Meta): 100 text msgs/s per page. Excess requests are queued, not rejected.
Debug delivery: `GET /service/actions/logs?event_id=...`.

## ⚠️ Not documented: verify with real traffic
1. The postback (button click) payload field. `parse.js` tries `postback.payload`, `message.quick_reply.payload`, `payload`.
2. The `action.follow_status` result. `parse.js` reads `data.request.customer_id` and tries `is_user_follow_business`, `is_following`, `following`, ... If it's unknown (`null`), the customer is allowed to continue.
3. Which field of the upload response has the URL. `client.js` takes the first `http…` string it finds.

How to check: send a real DM, then in Mongo `db.webhookevents.find().sort({createdAt:-1}).limit(5)` and read `raw`. Fix only `parse.js` / `client.js`.
