/**
 * Secure CLI-only script to create or promote an initial MateFlat admin account.
 * Users can never self-assign admin privileges via HTTP registration or profile routes.
 *
 * Usage:
 *   ADMIN_EMAIL=admin@mateflat.in ADMIN_PASSWORD=StrongAdminPassword123 node scripts/createAdmin.mjs
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from '../models/index.js';

dotenv.config();

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || 'FlatMate Administrator';

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in BACKEND/.env');
  }
  if (!email || !password || password.length < 8) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) environment variables.'
    );
  }

  await mongoose.connect(process.env.MONGO_URI);

  let adminUser = await User.findOne({ email });
  if (adminUser) {
    adminUser.role = 'admin';
    adminUser.accountStatus = 'active';
    await adminUser.save();
    console.log(`Updated existing user ${email} to admin role.`);
  } else {
    adminUser = await User.create({
      fullName,
      email,
      password,
      role: 'admin',
      isAgeConfirmed: true,
      accountStatus: 'active',
    });
    console.log(`Created new admin account: ${adminUser.email}`);
  }

  await mongoose.disconnect();
}

createAdmin().catch((err) => {
  console.error('Admin provisioning failed:', err.message);
  process.exit(1);
});
