import mongoose from 'mongoose';

// One event night. Example: { title: 'شب اول یلدا', keyword: 'yalda1', pricePerPerson: 1200000, capacity: 150 }
const nightSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    date: { type: Date, required: true },
    keyword: { type: String, required: true, unique: true }, // word the customer sends in direct
    pricePerPerson: { type: Number, required: true }, // Toman
    capacity: { type: Number, required: true }, // max people for this night
    description: { type: String, default: '' }, // event text sent to the customer (step 3)
    active: { type: Boolean, default: true }, // inactive = keyword is ignored
  },
  { timestamps: true },
);

export const Night = mongoose.model('Night', nightSchema);
