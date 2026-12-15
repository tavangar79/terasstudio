// Runs every minute in the background:
// WAIT_RECEIPT for too long -> EXPIRED (seats become free again) + tell the customer
import * as boxapi from '../boxapi/client.js';
import { Customer } from '../models/Customer.js';
import { Reservation, STATUS } from '../models/Reservation.js';
import { text } from '../bot/texts.js';

async function runOnce() {
  const expired = await Reservation.find({ status: STATUS.WAIT_RECEIPT, holdUntil: { $lt: new Date() } }).populate('night');
  for (const r of expired) {
    r.status = STATUS.EXPIRED;
    await r.save();
    await Customer.updateOne({ _id: r.customer, currentReservation: r._id }, { currentReservation: null });
    await boxapi.sendText(r.igUserId, await text('expired', { code: r.code, keyword: r.night.keyword }));
    console.log(`⌛ ${r.code} expired`);
  }
}

export function startJobs() {
  setInterval(() => runOnce().catch((err) => console.error('❌ job failed', err)), 60 * 1000);
}
