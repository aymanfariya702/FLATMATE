/**
 * Development-only seed script for testing flatmate discovery, filtering,
 * and preference-based compatibility matching.
 * Do NOT run in production.
 *
 * Usage:
 *   npm run seed:flatmates
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { FlatmateProfile, User } from '../models/index.js';

dotenv.config();

const DEMO_FLATMATES = [
  {
    user: {
      fullName: 'Aarav Nair',
      email: 'demo.aarav@mateflat.dev',
      age: 26,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['Indiranagar', 'Koramangala', 'HSR Layout'],
      minBudget: 12000,
      maxBudget: 18000,
      foodPreference: 'veg',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      workOrStudyStatus: 'working',
      occupation: 'Software Engineer',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2027-01-01'),
      aboutMe:
        'Work hybrid in Indiranagar. I keep common areas spotless, enjoy morning runs at Ulsoor Lake, and usually cook simple vegetarian meals on weekdays.',
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Ananya Rao',
      email: 'demo.ananya@mateflat.dev',
      age: 24,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['HSR Layout', 'BTM Layout', 'Koramangala'],
      minBudget: 10000,
      maxBudget: 15000,
      foodPreference: 'eggetarian',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'flexible',
      workOrStudyStatus: 'working',
      occupation: 'Product Designer',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2027-01-10'),
      aboutMe:
        'Friendly, quiet designer looking for a sunlit 2 or 3 BHK with respectful flatmates. Love filter coffee, weekend sketching, and keeping the kitchen organized.',
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Rohan Deshmukh',
      email: 'demo.rohan@mateflat.dev',
      age: 27,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['Whitefield', 'Marathahalli', 'Bellandur'],
      minBudget: 14000,
      maxBudget: 22000,
      foodPreference: 'non_veg',
      smokingPreference: 'occasional',
      sleepingSchedule: 'night_owl',
      workOrStudyStatus: 'working',
      occupation: 'Data Analyst',
      cleanlinessPreference: 'moderate',
      preferredMoveInDate: new Date('2027-01-15'),
      aboutMe:
        'Working near ITPL in a US-overlap shift, so I stay up a bit late with headphones on. Easygoing, love cricket and trying new biryani spots on weekends.',
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Meera Krishnan',
      email: 'demo.meera@mateflat.dev',
      age: 22,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['Jayanagar', 'JP Nagar', 'BTM Layout'],
      minBudget: 8000,
      maxBudget: 12000,
      foodPreference: 'vegan',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'early_bird',
      workOrStudyStatus: 'studying',
      occupation: 'M.Sc Data Science Student',
      cleanlinessPreference: 'very_tidy',
      preferredMoveInDate: new Date('2027-01-05'),
      aboutMe:
        'Postgraduate student looking for a calm, study-friendly flat near the metro. Plant-based cook, non-smoker, and happy to split groceries and utility bills transparently.',
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Kabir Sharma',
      email: 'demo.kabir@mateflat.dev',
      age: 28,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['Koramangala', 'Indiranagar', 'Bellandur'],
      minBudget: 18000,
      maxBudget: 28000,
      foodPreference: 'no_preference',
      smokingPreference: 'non_smoker',
      sleepingSchedule: 'flexible',
      workOrStudyStatus: 'working',
      occupation: 'Senior Frontend Developer',
      cleanlinessPreference: 'moderate',
      preferredMoveInDate: new Date('2027-02-01'),
      aboutMe:
        'Looking for a spacious 2 BHK near 80 Feet Road or Outer Ring Road. Chill vibe, occasional board game nights, and respectful of everyone’s work-from-home calls.',
      isActive: true,
    },
  },
  {
    user: {
      fullName: 'Priya Menon',
      email: 'demo.priya@mateflat.dev',
      age: 25,
      role: 'seeker',
    },
    profile: {
      preferredLocations: ['Malleshwaram', 'Hebbal', 'Yelahanka'],
      minBudget: 9500,
      maxBudget: 15000,
      foodPreference: 'veg',
      smokingPreference: 'no_preference',
      sleepingSchedule: 'night_owl',
      workOrStudyStatus: 'both',
      occupation: 'UI Developer & MBA Candidate',
      cleanlinessPreference: 'relaxed',
      preferredMoveInDate: new Date('2027-01-20'),
      aboutMe:
        'Balancing a full-time tech job with evening classes. Looking for a warm, no-drama shared flat in North Bengaluru with good WiFi and balcony space.',
      isActive: true,
    },
  },
];

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo flatmates in production environment.');
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in BACKEND/.env to run flatmate seeding.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const demoPassword = process.env.DEMO_SEEKER_PASSWORD || 'DemoSeeker#2026!';

  for (const item of DEMO_FLATMATES) {
    let user = await User.findOne({ email: item.user.email });
    if (!user) {
      user = await User.create({
        ...item.user,
        password: demoPassword,
        isAgeConfirmed: true,
        accountStatus: 'active',
      });
    } else {
      user.fullName = item.user.fullName;
      user.age = item.user.age;
      user.accountStatus = 'active';
      await user.save();
    }

    await FlatmateProfile.findOneAndUpdate(
      { user: user._id },
      { ...item.profile, user: user._id },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  console.log(
    `Seeded ${DEMO_FLATMATES.length} Bengaluru demo flatmate profiles for development testing.`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Demo flatmate seed failed:', err.message);
  process.exit(1);
});
