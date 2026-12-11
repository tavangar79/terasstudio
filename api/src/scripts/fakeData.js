// Fill the database with FAKE customers and reservations, so you can look at the admin panel
// before real customers arrive. Every step (status) gets some reservations, and the receipts
// are simple generated images.
//
// Usage:  npm run fake-data              add fake data
//         npm run fake-data -- --reset   delete ALL reservations/customers/webhook logs first
//
// ⚠️ Never run this on the real (production) database.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { connectDb } from '../db.js';
import { Night } from '../models/Night.js';
import { Customer } from '../models/Customer.js';
import { Reservation, STATUS } from '../models/Reservation.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { getSettings, nextReservationCode } from '../models/Settings.js';

const FIRST = ['علی', 'سارا', 'محمد', 'مریم', 'رضا', 'زهرا', 'حسین', 'نگار', 'امیر', 'الهام', 'مهدی', 'نازنین', 'پویا', 'شیوا', 'آرش', 'ترانه', 'کاوه', 'یاسمن'];
const LAST = ['رضایی', 'محمدی', 'احمدی', 'کریمی', 'حسینی', 'موسوی', 'جعفری', 'رحیمی', 'صادقی', 'نوری', 'تهرانی', 'شریفی'];
const LATIN = ['ali', 'sara', 'mmd', 'maryam', 'reza', 'zahra', 'hosein', 'negar', 'amir', 'elham', 'mahdi', 'nazanin', 'pouya', 'shiva', 'arash', 'taraneh', 'kaveh', 'yasaman'];

// How many reservations of each status we make for each night
const PLAN = {
  APPROVED: 22,
  PENDING_APPROVAL: 6,
  WAIT_RECEIPT: 4,
  WAIT_COUNT: 2,
  WAIT_NAME: 2,
  WAIT_FOLLOW: 2,
  CHECK_FOLLOW: 1,
  CANCELLED: 3,
  EXPIRED: 2,
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);

// A simple fake "bank receipt" picture (SVG = an image made of text, opens in any browser)
function receiptSvg({ total, card, code }) {
  const ref = between(100000000, 999999999);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
  <rect width="400" height="600" fill="#ffffff"/>
  <rect width="400" height="90" fill="#1565c0"/>
  <text x="200" y="55" font-size="28" fill="#fff" text-anchor="middle" font-family="Tahoma">رسید انتقال وجه</text>
  <text x="200" y="170" font-size="22" fill="#2e7d32" text-anchor="middle" font-family="Tahoma">✔ تراکنش موفق</text>
  <text x="360" y="250" font-size="18" fill="#555" text-anchor="end" font-family="Tahoma">مبلغ (تومان):</text>
  <text x="40" y="250" font-size="22" fill="#000" font-family="Tahoma" font-weight="bold">${total.toLocaleString('en-US')}</text>
  <text x="360" y="310" font-size="18" fill="#555" text-anchor="end" font-family="Tahoma">به کارت:</text>
  <text x="40" y="310" font-size="18" fill="#000" font-family="Tahoma">${card}</text>
  <text x="360" y="370" font-size="18" fill="#555" text-anchor="end" font-family="Tahoma">شماره پیگیری:</text>
  <text x="40" y="370" font-size="18" fill="#000" font-family="Tahoma">${ref}</text>
  <text x="200" y="560" font-size="14" fill="#999" text-anchor="middle" font-family="Tahoma">FAKE RECEIPT - ${code}</text>
</svg>`;
}

// Save a document but keep OUR createdAt/updatedAt (so the data looks spread over time)
async function saveWithTime(doc, createdAt, updatedAt = createdAt) {
  doc.createdAt = createdAt;
  doc.updatedAt = updatedAt;
  await doc.save({ timestamps: false });
  return doc;
}

await connectDb();

if (process.argv.includes('--reset')) {
  await Promise.all([Reservation.deleteMany({}), Customer.deleteMany({}), WebhookEvent.deleteMany({})]);
  console.log('🗑️  old reservations, customers and webhook logs deleted');
}

const settings = await getSettings();
const nights = await Night.find().sort({ date: 1 });
if (nights.length === 0) {
  console.log('No nights found. Run "npm run seed" first.');
  process.exit(1);
}

await fs.mkdir(config.uploadDir, { recursive: true });
let userNumber = between(10000, 50000);
let created = 0;

for (const night of nights) {
  for (const [status, howMany] of Object.entries(PLAN)) {
    for (let i = 0; i < howMany; i++) {
      // ---- the customer ----
      userNumber++;
      const igUserId = `178400000${String(userNumber).padStart(8, '0')}`; // text, because the number is too big for JS
      const username = `${pick(LATIN)}_${between(10, 999)}`;
      const startedAt = minutesAgo(between(10, 5 * 24 * 60)); // sometime in the last 5 days
      const customer = await saveWithTime(new Customer({ igUserId, username }), startedAt);

      // ---- the reservation: fill only the fields this step would have ----
      const r = new Reservation({
        code: await nextReservationCode(),
        customer: customer._id,
        igUserId,
        username,
        night: night._id,
        status,
      });

      const hasName = !['CHECK_FOLLOW', 'WAIT_FOLLOW', 'WAIT_NAME'].includes(status);
      const hasCount = hasName && status !== 'WAIT_COUNT';
      const hasReceipt = ['PENDING_APPROVAL', 'APPROVED', 'CANCELLED'].includes(status);

      if (hasName) r.name = `${pick(FIRST)} ${pick(LAST)}`;
      if (hasCount) {
        r.peopleCount = between(1, 6);
        r.pricePerPerson = night.pricePerPerson;
        r.totalPrice = r.peopleCount * night.pricePerPerson;
      }
      if (hasReceipt) {
        const fileName = `${r.code}-${Date.now()}.svg`;
        await fs.writeFile(path.join(config.uploadDir, fileName), receiptSvg({ total: r.totalPrice, card: settings.cardNumber, code: r.code }));
        r.receiptFile = fileName;
        r.receiptAt = new Date(startedAt.getTime() + between(5, 60) * 60 * 1000);
      }
      if (status === 'WAIT_RECEIPT') r.holdUntil = new Date(Date.now() + between(30, 170) * 60 * 1000);
      if (status === 'EXPIRED') r.holdUntil = new Date(startedAt.getTime() + settings.holdHours * 3600 * 1000);
      if (status === 'CANCELLED') {
        r.rejectReason = pick(['مبلغ واریزی اشتباه است', 'رسید نامعتبر است', 'واریزی به حساب ما نرسیده است']);
        r.rejectedBy = 'admin';
      }
      if (status === 'APPROVED') {
        r.approvedBy = 'admin';
        r.approvedAt = new Date(r.receiptAt.getTime() + between(5, 120) * 60 * 1000);
        r.qrToken = crypto.randomBytes(18).toString('base64url');

        // Some guests already came in: none / part of the group / everybody
        const arrived = pick([0, 0, 0, Math.ceil(r.peopleCount / 2), r.peopleCount]);
        if (arrived > 0) {
          const firstGroup = arrived === r.peopleCount && r.peopleCount > 1 && Math.random() < 0.5 ? arrived - 1 : arrived;
          r.checkins.push({ count: firstGroup, at: minutesAgo(between(30, 90)), by: 'door' });
          if (arrived > firstGroup) r.checkins.push({ count: arrived - firstGroup, at: minutesAgo(between(1, 29)), by: 'door' });
          r.arrivedCount = arrived;
        }
      }

      // Customers who are still talking to the bot point to this reservation
      if (['CHECK_FOLLOW', 'WAIT_FOLLOW', 'WAIT_NAME', 'WAIT_COUNT', 'WAIT_RECEIPT'].includes(status)) {
        customer.currentReservation = r._id;
        await customer.save({ timestamps: false });
      }

      const updatedAt = r.approvedAt || r.receiptAt || new Date(startedAt.getTime() + between(1, 10) * 60 * 1000);
      await saveWithTime(r, startedAt, updatedAt);
      created++;
    }
  }
  console.log(`✅ ${night.title}: fake reservations created`);
}

console.log(`🎉 ${created} fake reservations ready. Open the admin panel and look around.`);
await mongoose.disconnect();
