// boxapi sends every direct message / button click / action result here.
// In boxapi panel set the webhook URL to:  https://<your-domain>/webhook/boxapi
import express from 'express';
import { verifyBoxapi } from '../middleware/verifyBoxapi.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { parseWebhook } from '../boxapi/parse.js';
import { handleEvent } from '../bot/flow.js';

const router = express.Router();

router.post('/webhook/boxapi', verifyBoxapi, async (req, res) => {
  const body = req.body || {};
  const eventId = body.event_id || req.get('X-BoxApi-Event-Id') || `no-id-${Date.now()}-${Math.random()}`;

  // 1) Save the event. If it already exists, boxapi is sending it again -> skip.
  let saved;
  try {
    saved = await WebhookEvent.create({ eventId, type: body.event_type, raw: body });
  } catch (err) {
    if (err.code === 11000) return res.sendStatus(200); // duplicate
    throw err;
  }

  // 2) Answer boxapi quickly (otherwise it retries)
  res.sendStatus(200);

  // 3) Now do the real work
  try {
    const event = parseWebhook(body);
    console.log('📥', event);
    await handleEvent(event);
  } catch (err) {
    console.error('❌ webhook handling failed', err);
    await WebhookEvent.updateOne({ _id: saved._id }, { error: String(err.stack || err) });
  }
});

export default router;
