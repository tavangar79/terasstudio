// Create the 2 Yalda nights + default settings (only if they don't exist yet).
// You can change everything later in the admin panel.
// Usage: npm run seed
import mongoose from 'mongoose';
import { connectDb } from '../db.js';
import { Night } from '../models/Night.js';
import { getSettings } from '../models/Settings.js';

await connectDb();

const nights = [
  {
    title: 'شب اول یلدا',
    date: new Date('2026-12-20T20:00:00+03:30'),
    keyword: 'yalda1',
    pricePerPerson: 1200000,
    capacity: 150,
    description: 'شب یلدا با موسیقی زنده، شام و پذیرایی 🍉\nزمان: ۳۰ آذر، ساعت ۲۰',
  },
  {
    title: 'شب دوم یلدا',
    date: new Date('2026-12-21T20:00:00+03:30'),
    keyword: 'yalda2',
    pricePerPerson: 1200000,
    capacity: 150,
    description: 'شب یلدا با موسیقی زنده، شام و پذیرایی 🍉\nزمان: ۱ دی، ساعت ۲۰',
  },
];

for (const n of nights) {
  const exists = await Night.findOne({ keyword: n.keyword });
  if (exists) console.log(`- night "${n.keyword}" already exists`);
  else {
    await Night.create(n);
    console.log(`✅ night "${n.keyword}" created`);
  }
}

await getSettings();
console.log('✅ settings ready');
await mongoose.disconnect();
