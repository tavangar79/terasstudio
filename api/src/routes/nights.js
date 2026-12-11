import express from 'express';
import { requireLogin, requireRole } from '../middleware/auth.js';
import { Night } from '../models/Night.js';

const router = express.Router();
const FIELDS = ['title', 'date', 'keyword', 'pricePerPerson', 'capacity', 'description', 'active'];

function pick(body) {
  const data = {};
  for (const f of FIELDS) if (body[f] !== undefined) data[f] = body[f];
  return data;
}

// Everybody logged in can see the nights (door staff need them for the "tonight" page)
router.get('/api/nights', requireLogin, async (req, res) => {
  res.json(await Night.find().sort({ date: 1 }).lean());
});

router.post('/api/nights', requireRole('admin'), async (req, res) => {
  res.json(await Night.create(pick(req.body)));
});

router.put('/api/nights/:id', requireRole('admin'), async (req, res) => {
  const night = await Night.findByIdAndUpdate(req.params.id, pick(req.body), { returnDocument: 'after', runValidators: true });
  if (!night) return res.status(404).json({ error: 'Not found' });
  res.json(night);
});

export default router;
