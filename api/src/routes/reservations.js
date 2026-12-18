import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { config } from '../config.js';
import { requireRole } from '../middleware/auth.js';
import { Customer } from '../models/Customer.js';
import { Reservation, HOLDING_STATUSES } from '../models/Reservation.js';
import { approveReservation, moveReservation, rejectReservation, sendTicket } from '../bot/actions.js';
import { seatsLeft } from '../bot/flow.js';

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
    filter.$or = [{ name: regex }, { username: regex }, { code: regex }, { igUserId: regex }, { description: regex }];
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

// Edit name, people count and/or admin note   { name: 'Ali', peopleCount: 3, description: 'VIP table' }
// The customer is NOT told. The price per person stays what it was, only the total changes.
router.put('/api/reservations/:id', adminOnly, async (req, res) => {
  const reservation = await Reservation.findById(req.params.id).populate('night');
  if (!reservation) return res.status(404).json({ error: 'Not found' });
  const { name, peopleCount, description } = req.body || {};

  if (description !== undefined) reservation.description = String(description).trim();

  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ error: 'Name is empty' });
    reservation.name = String(name).trim();
  }

  if (peopleCount !== undefined) {
    const count = Number(peopleCount);
    if (!Number.isInteger(count) || count < 1) return res.status(400).json({ error: 'People count must be 1 or more' });
    if (count < reservation.arrivedCount) {
      return res.status(400).json({ error: `${reservation.arrivedCount} people already checked in` });
    }
    // More people on a seat-holding reservation -> the night must have the extra seats
    const extra = count - (reservation.peopleCount || 0);
    if (extra > 0 && HOLDING_STATUSES.includes(reservation.status)) {
      const left = await seatsLeft(reservation.night);
      if (left < extra) return res.status(400).json({ error: `Not enough seats (only ${left} left)` });
    }
    reservation.peopleCount = count;
    if (reservation.pricePerPerson) reservation.totalPrice = count * reservation.pricePerPerson;
  }

  await reservation.save();
  res.json(reservation);
});

// Delete a reservation for good (test data, spam...). Its receipt image is deleted too.
router.delete('/api/reservations/:id', adminOnly, async (req, res) => {
  const reservation = await Reservation.findByIdAndDelete(req.params.id);
  if (!reservation) return res.status(404).json({ error: 'Not found' });

  // If the customer was in the middle of this reservation, end their conversation
  await Customer.updateOne({ currentReservation: reservation._id }, { currentReservation: null });
  if (reservation.receiptFile) {
    await fs.unlink(path.join(config.uploadDir, path.basename(reservation.receiptFile))).catch(() => {}); // already gone is fine
  }
  res.json({ ok: true });
});

export default router;
