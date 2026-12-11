import mongoose from 'mongoose';

// Admin panel users.
// admin = everything, door = only scan QR and check people in
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'door'], default: 'door' },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
