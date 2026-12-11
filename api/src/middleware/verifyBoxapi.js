// Checks that the webhook really comes from boxapi (only when BOXAPI_WEBHOOK_SECRET is set).
// boxapi signs:  sha256=HMAC_SHA256(secret, "{timestamp}.{raw body}")
import crypto from 'node:crypto';
import { config } from '../config.js';

export function verifyBoxapi(req, res, next) {
  const secret = config.boxapi.webhookSecret;
  if (!secret) return next(); // no secret set -> skip the check

  const signature = req.get('X-BoxApi-Signature') || '';
  const timestamp = req.get('X-BoxApi-Timestamp') || '';
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));

  if (!signature || !timestamp || Number.isNaN(age) || age > 300) {
    return res.status(401).json({ error: 'bad signature headers' });
  }

  const expected =
    'sha256=' + crypto.createHmac('sha256', secret).update(`${timestamp}.`).update(req.rawBody || '').digest('hex');

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'bad signature' });
  }
  next();
}
