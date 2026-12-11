// Show a receipt image to the admin: GET /api/files/YL-1001-1734000000000.jpg
import express from 'express';
import path from 'node:path';
import { config } from '../config.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/api/files/:name', requireRole('admin'), (req, res) => {
  const name = path.basename(req.params.name); // basename = nobody can ask for "../../secret"
  res.sendFile(path.resolve(config.uploadDir, name), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'File not found' });
  });
});

export default router;
