import express from 'express';
import { requireRole } from '../middleware/auth.js';
import { Reservation } from '../models/Reservation.js';
import { approveReservation, moveReservation, rejectReservation, sendTicket } from '../bot/actions.js';

const router = express.Router();
const adminOnly = requireRole('admin');

// GET /api/reservations?night=<id>&status=PENDING_APPROVAL&q=ali
router.get('/api/reservations', adminOnly, async (req, res) => {
  const { night, status, q } = req.query;
  const filter = {};
  if (night) filter.night = night;
  if (status) filter.status = { $in: String(status).split(',') };
  if (q) {
    const regex = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { username: regex }, { code: regex }, { igUserId: regex }];
  }

  const reservations = await Reservation.find(filter)
    .populate('night', 'title keyword')
    .sort({ updatedAt: -1 })
    .limit(500)
    .lean();
  res.json(reservations);
});

router.get('/api/reservations/:id', adminOnly, async (req, res) => {
  const reservation = await Reservation.findById(req.params.id).populate('night').lean();
  if (!reservation) return res.status(404).json({ error: 'Not found' });
  res.json(reservation);
});

// Approve the receipt -> QR is sent to the customer
router.post('/api/reservations/:id/approve', adminOnly, async (req, res) => {
  res.json(await approveReservation(req.params.id, req.user.username));
});

// Reject the receipt   { reason: 'amount is wrong' }
router.post('/api/reservations/:id/reject', adminOnly, async (req, res) => {
  res.json(await rejectReservation(req.params.id, req.user.username, req.body?.reason));
});

// Move to another night   { night: '<nightId>', notify: true }
router.post('/api/reservations/:id/move', adminOnly, async (req, res) => {
  res.json(await moveReservation(req.params.id, req.body?.night, req.user.username, req.body?.notify));
});

// Send the QR ticket again (e.g. customer lost it)
router.post('/api/reservations/:id/resend-ticket', adminOnly, async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation?.qrToken) return res.status(400).json({ error: 'This reservation has no ticket' });
  await sendTicket(reservation);
  res.json({ ok: true });
});

export default router;
