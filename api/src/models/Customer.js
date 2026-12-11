import mongoose from 'mongoose';

// An Instagram user who talked to our page.
const customerSchema = new mongoose.Schema(
  {
    igUserId: { type: String, required: true, unique: true }, // sender.id from the webhook
    username: { type: String, default: '' }, // Instagram username (if we know it)
    // The reservation this customer is filling right now (null = not in a conversation)
    currentReservation: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', default: null },
  },
  { timestamps: true },
);

export const Customer = mongoose.model('Customer', customerSchema);
