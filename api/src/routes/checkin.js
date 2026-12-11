// Door check-in.
// The QR code has a link like https://<site>/t/<qrToken>. That page calls these APIs.
import express from 'express';
import { readUser, requireRole } from '../middleware/auth.js';
import { Night } from '../models/Night.js';
import { Reservation, STATUS } from '../models/Reservation.js';

const router = express.Router();
const staff = requireRole('admin', 'door');

// Is "now" inside this night's event time? (from 6 hours before start until 12 hours after)
function isNightNow(night) {
  const start = new Date(night.date).getTime();
  const now = Date.now();
  return now > start - 6 * 3600 * 1000 && now < start + 12 * 3600 * 1000;
}

// GET /api/tickets/:token
// - Customer (not logged in): only a small read-only summary
// - Staff (logged in): everything needed to check people in
router.get('/api/tickets/:token', async (req, res) => {
  const reservation = await Reservation.findOne({ qrToken: req.params.token }).populate('night').lean();
  if (!reservation) return res.status(404).json({ error: 'Ticket not found' });

  const summary = {
    code: reservation.code,
    name: reservation.name,
    night: { title: reservation.night.title, date: reservation.night.date },
    peopleCount: reservation.peopleCount,
    status: reservation.status,
  };

  const user = readUser(req);
  if (!user || !['admin', 'door'].includes(user.role)) return res.json({ ...summary, isStaff: false });

  res.json({
    ...summary,
    isStaff: true,
    role: user.role,
    username: reservation.username,
    igUserId: reservation.igUserId,
    arrivedCount: reservation.arrivedCount,
    remaining: reservation.peopleCount - reservation.arrivedCount,
    checkins: reservation.checkins,
    isRightNight: isNightNow(reservation.night),
  });
});

// POST /api/tickets/:token/checkin   { count: 3 }
// "3 people of this reservation are entering now"
router.post('/api/tickets/:token/checkin', staff, async (req, res) => {
  const count = Number(req.body?.count);
  if (!Number.isInteger(count) || count < 1) return res.status(400).json({ error: 'count must be 1 or more' });

  // ONE atomic database update: it only succeeds if arrived + count <= reserved.
  // So even if a copied QR is scanned at the same moment on 2 phones, we never let in too many people.
  const updated = await Reservation.findOneAndUpdate(
    {
      qrToken: req.params.token,
      status: STATUS.APPROVED,
      $expr: { $lte: [{ $add: ['$arrivedCount', count] }, '$peopleCount'] },
    },
    {
      $inc: { arrivedCount: count },
      $push: { checkins: { count, at: new Date(), by: req.user.username } },
    },
    { returnDocument: 'after' },
  );

  if (!updated) {
    const r = await Reservation.findOne({ qrToken: req.params.token });
    if (!r) return res.status(404).json({ error: 'Ticket not found' });
    if (r.status !== STATUS.APPROVED) return res.status(400).json({ error: 'This reservation is not approved' });
    return res.status(409).json({ error: `Only ${r.peopleCount - r.arrivedCount} people left on this ticket` });
  }
  res.json({ arrivedCount: updated.arrivedCount, remaining: updated.peopleCount - updated.arrivedCount });
});

// POST /api/tickets/:token/undo  -> remove the last check-in (admin only, for mistakes)
router.post('/api/tickets/:token/undo', requireRole('admin'), async (req, res) => {
  const r = await Reservation.findOne({ qrToken: req.params.token });
  if (!r || r.checkins.length === 0) return res.status(400).json({ error: 'Nothing to undo' });
  const last = r.checkins.pop();
  r.arrivedCount -= last.count;
  await r.save();
  res.json({ arrivedCount: r.arrivedCount, remaining: r.peopleCount - r.arrivedCount });
});

// GET /api/door/tonight?night=<id>&q=ali
// List of approved reservations of a night (default: the night closest to now) + totals
router.get('/api/door/tonight', staff, async (req, res) => {
  const nights = await Night.find({ active: true }).sort({ date: 1 }).lean();
  if (nights.length === 0) return res.json({ night: null, nights: [], reservations: [], totals: {} });

  const night =
    nights.find((n) => String(n._id) === req.query.night) ||
    [...nights].sort((a, b) => Math.abs(new Date(a.date) - Date.now()) - Math.abs(new Date(b.date) - Date.now()))[0];

  const all = await Reservation.find({ night: night._id, status: STATUS.APPROVED })
    .select('code name username peopleCount arrivedCount qrToken checkins')
    .sort({ name: 1 })
    .lean();

  const totals = {
    reservations: all.length,
    expected: all.reduce((sum, r) => sum + r.peopleCount, 0),
    arrived: all.reduce((sum, r) => sum + r.arrivedCount, 0),
  };

  const q = String(req.query.q || '').toLowerCase().trim();
  const reservations = q
    ? all.filter((r) => [r.code, r.name, r.username].some((v) => String(v || '').toLowerCase().includes(q)))
    : all;

  res.json({ night, nights, reservations, totals });
});

export default router;
