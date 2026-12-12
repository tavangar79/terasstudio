// The conversation logic (the "steps").
//
// Every message from Instagram comes to handleEvent(event).
// `event` is the simple object made by boxapi/parse.js, for example:
//   { kind: 'text', senderId: '111', text: 'yalda1' }
//
// The customer's current step is saved in reservation.status.
// We look at the status and decide what to do with the message (see the `switch` below).

import fs from 'node:fs/promises';
import path from 'node:path';
import * as boxapi from '../boxapi/client.js';
import { config } from '../config.js';
import { Customer } from '../models/Customer.js';
import { Night } from '../models/Night.js';
import { Reservation, STATUS, HOLDING_STATUSES } from '../models/Reservation.js';
import { getSettings, nextReservationCode } from '../models/Settings.js';
import { text } from './texts.js';
import { normalizeText, toEnglishDigits, formatToman } from './utils.js';

// Statuses where the customer is still "talking" with the bot
const IN_PROGRESS = [STATUS.CHECK_FOLLOW, STATUS.WAIT_FOLLOW, STATUS.WAIT_NAME, STATUS.WAIT_COUNT, STATUS.WAIT_RECEIPT];

export async function handleEvent(event) {
  if (event.kind === 'ignore' || !event.senderId) return;

  // boxapi answered our "who is this user?" question
  if (event.kind === 'profile') {
    if (!event.username) return;
    await Customer.updateOne({ igUserId: event.senderId }, { username: event.username });
    await Reservation.updateMany({ igUserId: event.senderId }, { username: event.username });
    return;
  }

  const customer = await findOrCreateCustomer(event.senderId);

  // Step 1: a keyword (like "yalda1") always starts a new reservation
  if (event.kind === 'text') {
    const night = await findNightByKeyword(event.text);
    if (night) return startReservation(customer, night);
  }

  // Not a keyword: continue the customer's current reservation (if any)
  const reservation = customer.currentReservation
    ? await Reservation.findById(customer.currentReservation).populate('night')
    : null;

  // No active conversation -> this is a normal DM, the bot stays silent
  if (!reservation || !IN_PROGRESS.includes(reservation.status)) return;

  switch (reservation.status) {
    case STATUS.CHECK_FOLLOW:
    case STATUS.WAIT_FOLLOW:
      if (event.kind === 'follow') return onFollowResult(reservation, event.following);
      if (event.kind === 'button' && event.payload === 'CHECK_FOLLOW') {
        // Customer says "I followed" -> ask boxapi again
        reservation.status = STATUS.CHECK_FOLLOW;
        await reservation.save();
        return boxapi.checkFollow(reservation.igUserId);
      }
      if (reservation.status === STATUS.WAIT_FOLLOW && event.kind === 'text') {
        return sendFollowButton(reservation, 'notFollowing');
      }
      return;

    case STATUS.WAIT_NAME:
      return onName(reservation, event);

    case STATUS.WAIT_COUNT:
      return onCount(reservation, event);

    case STATUS.WAIT_RECEIPT:
      return onReceipt(reservation, event);
  }
}

// ---------- Step 1: keyword ----------

async function startReservation(customer, night) {
  const userId = customer.igUserId;

  if ((await seatsLeft(night)) <= 0) {
    return boxapi.sendText(userId, await text('nightFull', { night: night.title }));
  }

  // If the customer was in the middle of another reservation, cancel it and start fresh
  await Reservation.updateMany(
    { customer: customer._id, status: { $in: IN_PROGRESS } },
    { status: STATUS.CANCELLED, rejectReason: 'restarted by customer' },
  );

  const reservation = await Reservation.create({
    code: await nextReservationCode(),
    customer: customer._id,
    igUserId: userId,
    username: customer.username,
    night: night._id,
    status: STATUS.CHECK_FOLLOW,
  });
  customer.currentReservation = reservation._id;
  await customer.save();

  // Step 2: ask boxapi if the user follows us. The answer comes later as a 'follow' event.
  await boxapi.checkFollow(userId);
}

// ---------- Step 2: follow check ----------

async function onFollowResult(reservation, following) {
  if (following === false) {
    // First time: "please follow us". After pressing the button again: "we still don't see your follow".
    const key = reservation.status === STATUS.WAIT_FOLLOW ? 'stillNotFollowing' : 'notFollowing';
    reservation.status = STATUS.WAIT_FOLLOW;
    await reservation.save();
    return sendFollowButton(reservation, key);
  }

  if (following === null) console.warn(`⚠️ follow status unknown for ${reservation.igUserId}, letting them continue`);
  return askName(reservation);
}

async function sendFollowButton(reservation, textKey) {
  await boxapi.sendButtons(reservation.igUserId, await text(textKey), [
    { title: await text('followButton'), payload: 'CHECK_FOLLOW' },
  ]);
}

// Step 3 + 4: send the event description and ask the name.
// Exported because jobs/expireHolds.js also uses it (when boxapi never answers the follow check).
export async function askName(reservation) {
  if (!reservation.populated('night')) await reservation.populate('night');
  reservation.status = STATUS.WAIT_NAME;
  await reservation.save();

  if (reservation.night.description) {
    await boxapi.sendText(reservation.igUserId, reservation.night.description);
    // boxapi delivers in the background: without a pause the short "enter name" text can arrive before the long description.
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  await boxapi.sendText(reservation.igUserId, await text('askName'));
}

// ---------- Step 5 + 6: name ----------

async function onName(reservation, event) {
  const name = event.kind === 'text' ? event.text.trim() : '';
  if (name.length < 2 || name.length > 60) {
    return boxapi.sendText(reservation.igUserId, await text('badName'));
  }

  reservation.name = name;
  reservation.status = STATUS.WAIT_COUNT;
  await reservation.save();
  await boxapi.sendText(reservation.igUserId, await text('askCount', { name }));
}

// ---------- Step 7 + 8: people count -> price ----------

async function onCount(reservation, event) {
  const settings = await getSettings();
  const night = reservation.night;
  const count = event.kind === 'text' ? Number(toEnglishDigits(event.text).trim()) : NaN;

  if (!Number.isInteger(count) || count < 1 || count > settings.maxPeople) {
    return boxapi.sendText(reservation.igUserId, await text('badCount', { max: settings.maxPeople }));
  }

  const left = await seatsLeft(night);
  if (left <= 0) {
    reservation.status = STATUS.CANCELLED;
    reservation.rejectReason = 'night is full';
    await reservation.save();
    return boxapi.sendText(reservation.igUserId, await text('nightFull', { night: night.title }));
  }
  if (count > left) {
    return boxapi.sendText(reservation.igUserId, await text('notEnoughSeats', { night: night.title, left }));
  }

  reservation.peopleCount = count;
  reservation.pricePerPerson = night.pricePerPerson;
  reservation.totalPrice = count * night.pricePerPerson;
  reservation.status = STATUS.WAIT_RECEIPT;
  reservation.holdUntil = new Date(Date.now() + settings.holdHours * 60 * 60 * 1000);
  await reservation.save();

  await boxapi.sendText(
    reservation.igUserId,
    await text('payment', {
      count,
      price: formatToman(night.pricePerPerson),
      total: formatToman(reservation.totalPrice),
      card: settings.cardNumber,
      owner: settings.cardOwner,
      hours: settings.holdHours,
    }),
  );
}

// ---------- Step 9: receipt image ----------

async function onReceipt(reservation, event) {
  if (event.kind !== 'image') {
    return boxapi.sendText(reservation.igUserId, await text('askReceiptImage'));
  }

  // Instagram image links expire, so we download the image and save it in the uploads folder
  reservation.receiptUrl = event.imageUrl;
  try {
    const res = await fetch(event.imageUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ext = (res.headers.get('content-type') || '').includes('png') ? 'png' : 'jpg';
    const fileName = `${reservation.code}-${Date.now()}.${ext}`; // e.g. YL-1001-1734000000000.jpg
    await fs.mkdir(config.uploadDir, { recursive: true });
    await fs.writeFile(path.join(config.uploadDir, fileName), Buffer.from(await res.arrayBuffer()));
    reservation.receiptFile = fileName;
  } catch (err) {
    console.error('⚠️ could not download receipt image, keeping only the URL', err.message);
  }

  reservation.status = STATUS.PENDING_APPROVAL;
  reservation.receiptAt = new Date();
  await reservation.save();

  // Conversation is finished; from now on the customer's DMs are normal DMs again
  await Customer.updateOne({ _id: reservation.customer }, { currentReservation: null });

  await boxapi.sendText(reservation.igUserId, await text('receiptReceived', { code: reservation.code }));
}

// ---------- helpers ----------

async function findOrCreateCustomer(igUserId) {
  let customer = await Customer.findOne({ igUserId });
  if (!customer) {
    customer = await Customer.create({ igUserId });
    // Ask boxapi for the username (answer comes later as a 'profile' event)
    boxapi.requestProfile(igUserId).catch((err) => console.error('⚠️ show_profile failed', err.message));
  }
  return customer;
}

async function findNightByKeyword(message) {
  const word = normalizeText(message);
  if (!word) return null;
  const nights = await Night.find({ active: true });
  return nights.find((n) => normalizeText(n.keyword) === word) || null;
}

// How many free seats a night still has
export async function seatsLeft(night) {
  const [result] = await Reservation.aggregate([
    { $match: { night: night._id, status: { $in: HOLDING_STATUSES } } },
    { $group: { _id: null, people: { $sum: '$peopleCount' } } },
  ]);
  return night.capacity - (result?.people || 0);
}
