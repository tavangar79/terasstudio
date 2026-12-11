import express from 'express';
import bcrypt from 'bcryptjs';
import { requireRole } from '../middleware/auth.js';
import { User } from '../models/User.js';

const router = express.Router();
const adminOnly = requireRole('admin');

router.get('/api/users', adminOnly, async (req, res) => {
  res.json(await User.find({}, 'username role createdAt').sort({ username: 1 }).lean());
});

// { username, password, role }
router.post('/api/users', adminOnly, async (req, res) => {
  const { username, password, role } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password are required' });
  const user = await User.create({ username, role, passwordHash: await bcrypt.hash(password, 10) });
  res.json({ _id: user._id, username: user.username, role: user.role });
});

// Change role and/or password  { role, password }
router.put('/api/users/:id', adminOnly, async (req, res) => {
  const update = {};
  if (req.body?.role) update.role = req.body.role;
  if (req.body?.password) update.passwordHash = await bcrypt.hash(req.body.password, 10);
  await User.updateOne({ _id: req.params.id }, update);
  res.json({ ok: true });
});

router.delete('/api/users/:id', adminOnly, async (req, res) => {
  if (String(req.params.id) === String(req.user.id)) return res.status(400).json({ error: "You can't delete yourself" });
  await User.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
});

export default router;
