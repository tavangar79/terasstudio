// Numbers for the dashboard: for each night, how many reservations are at each step,
// how many seats are sold / held / free, and how many people have arrived.
import express from 'express';
import { requireRole } from '../middleware/auth.js';
import { Night } from '../models/Night.js';
import { Reservation, STATUS } from '../models/Reservation.js';

const router = express.Router();

router.get('/api/stats', requireRole('admin'), async (req, res) => {
  const nights = await Night.find().sort({ date: 1 }).lean();

  const rows = await Reservation.aggregate([
    {
      $group: {
        _id: { night: '$night', status: '$status' },
        reservations: { $sum: 1 },
        people: { $sum: { $ifNull: ['$peopleCount', 0] } },
        arrived: { $sum: '$arrivedCount' },
      },
    },
  ]);

  const result = nights.map((night) => {
    const mine = rows.filter((r) => String(r._id.night) === String(night._id));
    const byStatus = {};
    for (const s of Object.values(STATUS)) byStatus[s] = { reservations: 0, people: 0 };
    let arrived = 0;
    for (const r of mine) {
      byStatus[r._id.status] = { reservations: r.reservations, people: r.people };
      arrived += r.arrived;
    }
    const sold = byStatus.APPROVED.people;
    const held = byStatus.WAIT_RECEIPT.people + byStatus.PENDING_APPROVAL.people;
    return { night, byStatus, sold, held, free: night.capacity - sold - held, arrived };
  });

  res.json(result);
});

export default router;
