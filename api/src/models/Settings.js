import mongoose from 'mongoose';

// Only ONE settings document exists. Use getSettings() to read it.
const settingsSchema = new mongoose.Schema({
  cardNumber: { type: String, default: '6037-0000-0000-0000' },
  cardOwner: { type: String, default: '' },
  maxPeople: { type: Number, default: 20 }, // max people in one reservation
  holdHours: { type: Number, default: 3 }, // hours we wait for the receipt before freeing the seats
  texts: { type: Map, of: String, default: {} }, // custom bot texts (override bot/texts.js)
  lastCode: { type: Number, default: 1000 }, // counter for reservation codes (YL-1001, YL-1002, ...)
});

export const Settings = mongoose.model('Settings', settingsSchema);

export async function getSettings() {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  return settings;
}

// Returns the next reservation code, like "YL-1001"
export async function nextReservationCode() {
  await getSettings(); // make sure the document exists
  const s = await Settings.findOneAndUpdate({}, { $inc: { lastCode: 1 } }, { returnDocument: 'after' });
  return `YL-${s.lastCode}`;
}
