// Create (or reset the password of) a panel user.
// Usage:  npm run create-admin -- <username> <password> [admin|door]
// Example: npm run create-admin -- ali 123456 admin
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb } from '../db.js';
import { User } from '../models/User.js';

const [username, password, role = 'admin'] = process.argv.slice(2);
if (!username || !password) {
  console.log('Usage: npm run create-admin -- <username> <password> [admin|door]');
  process.exit(1);
}

await connectDb();
const passwordHash = await bcrypt.hash(password, 10);
await User.findOneAndUpdate({ username }, { username, passwordHash, role }, { upsert: true });
console.log(`✅ User "${username}" saved with role "${role}"`);
await mongoose.disconnect();
