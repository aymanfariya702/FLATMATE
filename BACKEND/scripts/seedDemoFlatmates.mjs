/**
 * Development-only idempotent seed script for demo flatmate accounts & profiles.
 * Do NOT run in production. Does not overwrite existing non-demo user accounts.
 *
 * Usage:
 *   npm run seed:flatmates
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { FlatmateProfile, User } from '../models/index.js';

dotenv.config();

const DEMO_VIEWER_PASSWORD =
  process.env.DEMO_VIEWER_PASSWORD || 'DemoViewer#2026!';
const DEMO_FLATMATE_PASSWORD =
  process.env.DEMO_FLATMATE_PASSWORD || 'DemoMate#2026!';

const DEMO_ACCOUNTS = [
  {
    user: {
      fullName: 'Rohan Kulkarni',
      email: 'demo.viewer@flatmate.dev',
      password: DEMO_VIEWER_PASSWORD,
      role: 'seeker',
      age: 25,
      phoneNumber: '9845011220',
      profilePhoto: '/uploads/demo/avatar-rohan.svg',
      isAgeConfirmed: true,
    },
    profile: {
      workOrStudyStatus: 'working',
      occupation: 'Product Designer (Demo Viewer)',
      aboutMe:
        'Demo viewer account: product designer relocating to Bengaluru, looking for a clean, quiet 2BHK or 3BHK in Indiranagar or Koramangala.',
      preferredLocations: ['Indiranagar', 'Koramangala'],
      minBudget: 14000,
      maxBudget: 22000,
      foodPreference: 'non_veg',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2026-02-01'),
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Aarav Sharma',
      email: 'demo.aarav@flatmate.dev',
      password: DEMO_FLATMATE_PASSWORD,
      role: 'seeker',
      age: 25,
      phoneNumber: '9845022331',
      profilePhoto: '/uploads/demo/avatar-aarav.jpg',
      isAgeConfirmed: true,
    },
    profile: {
      workOrStudyStatus: 'working',
      occupation: 'Software Engineer',
      aboutMe:
        'Sample flatmate profile: backend engineer working near Indiranagar 100ft Rd. Early riser, enjoys weekend cycling and keeping common areas spotless.',
      preferredLocations: ['Indiranagar', 'Koramangala'],
      minBudget: 15000,
      maxBudget: 23000,
      foodPreference: 'non_veg',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2026-02-05'),
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Sneha Nair',
      email: 'demo.sneha@flatmate.dev',
      password: DEMO_FLATMATE_PASSWORD,
      role: 'seeker',
      age: 24,
      phoneNumber: '9845033442',
      profilePhoto: '/uploads/demo/avatar-sneha.jpg',
      isAgeConfirmed: true,
    },
    profile: {
      workOrStudyStatus: 'working',
      occupation: 'UX Designer',
      aboutMe:
        'Sample flatmate profile: UX designer working hybrid in Koramangala. Vegetarian, tidy, flexible routine, and loves indoor plants.',
      preferredLocations: ['HSR Layout', 'Koramangala'],
      minBudget: 12000,
      maxBudget: 18000,
      foodPreference: 'veg',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'flexible',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2026-02-15'),
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Vikramaditya Rao',
      email: 'demo.vikram@flatmate.dev',
      password: DEMO_FLATMATE_PASSWORD,
      role: 'seeker',
      age: 26,
      phoneNumber: '9845044553',
      profilePhoto: '/uploads/demo/avatar-vikram.jpg',
      isAgeConfirmed: true,
    },
    profile: {
      workOrStudyStatus: 'working',
      occupation: 'Data Analyst',
      aboutMe:
        'Sample flatmate profile: data analyst working in Whitefield. Night owl who games on weekends and prefers relaxed house rules.',
      preferredLocations: ['Whitefield', 'Marathahalli'],
      minBudget: 10000,
      maxBudget: 15000,
      foodPreference: 'eggetarian',
      smokingPreference: 'occasional',
      sleepingSchedule: 'night_owl',
      cleanlinessPreference: 'moderate',
      preferredMoveInDate: new Date('2026-03-10'),
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Ananya Deshmukh',
      email: 'demo.ananya@flatmate.dev',
      password: DEMO_FLATMATE_PASSWORD,
      role: 'seeker',
      age: 23,
      phoneNumber: '9845055664',
      profilePhoto: '/uploads/demo/avatar-ananya.jpg',
      isAgeConfirmed: true,
    },
    profile: {
      workOrStudyStatus: 'studying',
      occupation: 'M.Des Student',
      aboutMe:
        'Sample flatmate profile: postgraduate design student looking for a peaceful shared flat near Indiranagar or BTM Layout.',
      preferredLocations: ['Indiranagar', 'BTM Layout'],
      minBudget: 13000,
      maxBudget: 20000,
      foodPreference: 'vegan',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2026-02-10'),
      isActive: true,
    },
  },
];

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo flatmates in production environment.');
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in BACKEND/.env to run demo seeding.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  for (const entry of DEMO_ACCOUNTS) {
    let user = await User.findOne({ email: entry.user.email });
    if (!user) {
      user = await User.create(entry.user);
    } else if (!user.profilePhoto && entry.user.profilePhoto) {
      user.profilePhoto = entry.user.profilePhoto;
      await user.save();
    }

    await FlatmateProfile.findOneAndUpdate(
      { user: user._id },
      { ...entry.profile, user: user._id },
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log(
    `Seeded ${DEMO_ACCOUNTS.length} Bengaluru demo flatmate accounts & profiles for development testing.`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Demo flatmate seed failed:', err.message);
  process.exit(1);
});
