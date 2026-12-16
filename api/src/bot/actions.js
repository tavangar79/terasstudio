// Things the ADMIN does that also send a message to the customer.
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import * as boxapi from '../boxapi/client.js';
import { config } from '../config.js';
import { Night } from '../models/Night.js';
import { Reservation, STATUS, HOLDING_STATUSES } from '../models/Reservation.js';
import { seatsLeft } from './flow.js';
import { text } from './texts.js';

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

// Step 10: approve -> make QR code -> send it to the customer
export async function approveReservation(id, adminUsername) {
  const reservation = await Reservation.findById(id).populate('night');
  if (!reservation) throw httpError(404, 'Reservation not found');
  if (reservation.status !== STATUS.PENDING_APPROVAL) throw httpError(400, 'Only pending reservations can be approved');

  // A long random secret. Nobody can guess it, so nobody can open other people's tickets.
  reservation.qrToken = crypto.randomBytes(18).toString('base64url'); // 24 characters
  reservation.status = STATUS.APPROVED;
  reservation.approvedBy = adminUsername;
  reservation.approvedAt = new Date();
  await reservation.save();

  await sendTicket(reservation);
  return reservation;
}

// Send (or send again) the QR ticket of an approved reservation
export async function sendTicket(reservation) {
  if (!reservation.populated('night')) await reservation.populate('night');

  const ticketUrl = `${config.publicUrl}/t/${reservation.qrToken}`;
  const png = await QRCode.toBuffer(ticketUrl, { width: 600, margin: 2 });
  const imageUrl = await boxapi.uploadImage(png, `${reservation.code}.png`, 'image/png');

  await boxapi.sendText(
    reservation.igUserId,
    await text('approved', {
      night: reservation.night.title,
      name: reservation.name,
      count: reservation.peopleCount,
      code: reservation.code,
    }),
  );
  await boxapi.sendImage(reservation.igUserId, imageUrl);
  console.log(`🎟️  ticket ${reservation.code}: ${ticketUrl}`);
}

// Reject the receipt -> reservation is cancelled, customer gets the reason
export async function rejectReservation(id, adminUsername, reason) {
  const reservation = await Reservation.findById(id).populate('night');
  if (!reservation) throw httpError(404, 'Reservation not found');
  if (reservation.status !== STATUS.PENDING_APPROVAL) throw httpError(400, 'Only pending reservations can be rejected');

  reservation.status = STATUS.CANCELLED;
  reservation.rejectReason = reason || '-';
  reservation.rejectedBy = adminUsername;
  await reservation.save();

  await boxapi.sendText(
    reservation.igUserId,
    await text('rejected', { reason: reservation.rejectReason, keyword: reservation.night.keyword }),
  );
  return reservation;
}

// Move a reservation to another night (e.g. the customer asked to come on the other night).
// The price stays what the customer already paid. The QR token stays the same, so the old ticket still works.
export async function moveReservation(id, nightId, adminUsername, notify) {
  const reservation = await Reservation.findById(id).populate('night');
  if (!reservation) throw httpError(404, 'Reservation not found');
  if (!HOLDING_STATUSES.includes(reservation.status)) throw httpError(400, 'Only active reservations can be moved');
  if (reservation.arrivedCount > 0) throw httpError(400, 'Guests of this reservation have already checked in');

  const night = await Night.findById(nightId);
  if (!night) throw httpError(404, 'Night not found');
  if (night._id.equals(reservation.night._id)) throw httpError(400, 'Reservation is already on this night');

  const left = await seatsLeft(night);
  if (left < reservation.peopleCount) throw httpError(400, `Not enough seats on ${night.title} (only ${left} left)`);

  reservation.movedFrom = reservation.night.title;
  reservation.movedBy = adminUsername;
  reservation.movedAt = new Date();
  reservation.night = night;
  await reservation.save();

  if (notify) {
    await boxapi.sendText(reservation.igUserId, await text('moved', { code: reservation.code, night: night.title }));
  }
  return reservation;
}
