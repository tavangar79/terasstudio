import express from 'express';
import { requireRole } from '../middleware/auth.js';
import { getSettings } from '../models/Settings.js';
import { DEFAULT_TEXTS } from '../bot/texts.js';

const router = express.Router();

// Returns the settings + all bot texts (custom text if set, otherwise the default)
router.get('/api/settings', requireRole('admin'), async (req, res) => {
  const s = await getSettings();
  const texts = {};
  for (const key of Object.keys(DEFAULT_TEXTS)) texts[key] = s.texts.get(key) || DEFAULT_TEXTS[key];
  res.json({ cardNumber: s.cardNumber, cardOwner: s.cardOwner, maxPeople: s.maxPeople, holdHours: s.holdHours, texts, defaultTexts: DEFAULT_TEXTS });
});

router.put('/api/settings', requireRole('admin'), async (req, res) => {
  const s = await getSettings();
  const { cardNumber, cardOwner, maxPeople, holdHours, texts } = req.body || {};
  if (cardNumber !== undefined) s.cardNumber = cardNumber;
  if (cardOwner !== undefined) s.cardOwner = cardOwner;
  if (maxPeople !== undefined) s.maxPeople = Number(maxPeople);
  if (holdHours !== undefined) s.holdHours = Number(holdHours);
  if (texts) {
    // Only save texts that are different from the default
    for (const key of Object.keys(DEFAULT_TEXTS)) {
      if (texts[key] && texts[key] !== DEFAULT_TEXTS[key]) s.texts.set(key, texts[key]);
      else s.texts.delete(key);
    }
  }
  await s.save();
  res.json({ ok: true });
});

export default router;
