import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { requireLogin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/auth/login   { username, password }
router.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ error: 'Wrong username or password' });
  }

  const payload = { id: user._id, username: user.username, role: user.role };
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
  res.cookie('token', token, {
    httpOnly: true, // JavaScript in the browser can't read it (safer)
    sameSite: 'lax',
    secure: config.publicUrl.startsWith('https'),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json(payload);
});

router.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

// Who am I? (the panel calls this when it opens)
router.get('/api/auth/me', requireLogin, (req, res) => {
  const { id, username, role } = req.user;
  res.json({ id, username, role });
});

export default router;
