// Show a receipt image to the admin: GET /api/files/YL-1001-1734000000000.jpg
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { requireRole } from '../middleware/auth.js';
import { Reservation } from '../models/Reservation.js';

const router = express.Router();

router.get('/api/files/:name', requireRole('admin'), async (req, res) => {
  const name = path.basename(req.params.name); // basename = nobody can ask for "../../secret"
  const filePath = path.resolve(config.uploadDir, name);

  // File missing (e.g. the uploads folder was wiped by a deploy without a persistent disk):
  // try to download it again from the original Instagram link. Those links expire after some days.
  const exists = await fs.access(filePath).then(() => true, () => false);
  if (!exists) {
    const reservation = await Reservation.findOne({ receiptFile: name }).lean();
    const saved = reservation?.receiptUrl && (await downloadAgain(reservation.receiptUrl, filePath));
    if (!saved) return res.status(404).json({ error: 'File not found' });
  }

  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'File not found' });
  });
});

async function downloadAgain(url, filePath) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, Buffer.from(await res.arrayBuffer()));
    console.log(`♻️  receipt downloaded again: ${path.basename(filePath)}`);
    return true;
  } catch (err) {
    console.error(`⚠️ receipt ${path.basename(filePath)} is lost, Instagram link no longer works:`, err.message);
    return false;
  }
}

export default router;
