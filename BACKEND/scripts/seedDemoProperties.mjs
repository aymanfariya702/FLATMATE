/**
 * Development-only seed script for testing accommodation discovery and filtering.
 * Do NOT run in production.
 *
 * Usage:
 *   npm run seed:demo
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Property, User } from '../models/index.js';

dotenv.config();

const DEMO_OWNER_EMAIL = 'demo.owner.bengaluru@mateflat.dev';

const DEMO_LISTINGS = [
  {
    title: 'Bright 2 BHK Flat near 100 Feet Road',
    description:
      'Well-ventilated 2 BHK apartment in Indiranagar with modular kitchen, spacious balcony, dedicated two-wheeler parking, and quick access to metro connectivity.',
    propertyType: 'flat',
    location: 'Indiranagar',
    address: '12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560008',
    monthlyRent: 28000,
    deposit: 90000,
    bedrooms: 2,
    furnishingStatus: 'semi_furnished',
    amenities: ['WiFi', 'Modular Kitchen', 'Balcony', 'Parking', 'Power Backup'],
    images: ['/uploads/demo/prop-indiranagar.jpg'],
    availabilityStatus: 'available',
  },
  {
    title: 'Private Furnished Room in Quiet HSR Sector 2 Home',
    description:
      'Single occupancy furnished room with attached bathroom, wardrobe, study desk, and shared kitchen access in a calm residential lane in HSR Layout.',
    propertyType: 'room',
    location: 'HSR Layout',
    address: '19th Cross Road, Sector 2, HSR Layout, Bengaluru 560102',
    monthlyRent: 14500,
    deposit: 40000,
    bedrooms: 1,
    furnishingStatus: 'furnished',
    amenities: ['WiFi', 'Washing Machine', 'Fridge', 'Power Backup', 'Security / CCTV'],
    images: ['/uploads/demo/prop-hsr-room.jpg'],
    availabilityStatus: 'available',
  },
  {
    title: 'Executive Single & Twin Sharing PG near ITPL',
    description:
      'Clean co-living PG accommodation in Whitefield within walking distance of ITPL tech parks. Includes housekeeping, high-speed WiFi, and home-style meals.',
    propertyType: 'pg',
    location: 'Whitefield',
    address: 'Pattandur Agrahara Main Road, Whitefield, Bengaluru 560066',
    monthlyRent: 12000,
    deposit: 15000,
    bedrooms: 0,
    furnishingStatus: 'furnished',
    amenities: ['WiFi', 'Meals Included', 'Housekeeping', 'Lift', 'Security / CCTV'],
    images: ['/uploads/demo/prop-whitefield-pg.jpg'],
    availabilityStatus: 'available',
  },
  {
    title: 'Spacious 3 BHK Apartment in Koramangala 4th Block',
    description:
      'Unfurnished 3 BHK family or flatmate-friendly apartment close to cafes, parks, and Sony World Junction. Ideal for working professionals or postgraduate students.',
    propertyType: 'flat',
    location: 'Koramangala',
    address: '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
    monthlyRent: 36000,
    deposit: 120000,
    bedrooms: 3,
    furnishingStatus: 'unfurnished',
    amenities: ['Lift', 'Parking', 'Security / CCTV', 'Balcony'],
    images: ['/uploads/demo/prop-koramangala-3bhk.jpg'],
    availabilityStatus: 'available',
  },
  {
    title: 'Airy Private Room in BTM 2nd Stage',
    description:
      'Comfortable private bedroom in a 2 BHK flat with shared living room, high-speed fiber internet, and easy bus/metro access toward Silk Board and Jayanagar.',
    propertyType: 'room',
    location: 'BTM Layout',
    address: '7th Cross Road, BTM 2nd Stage, Bengaluru 560076',
    monthlyRent: 11500,
    deposit: 30000,
    bedrooms: 1,
    furnishingStatus: 'semi_furnished',
    amenities: ['WiFi', 'Washing Machine', 'Fridge'],
    images: ['/uploads/demo/prop-btm-room.svg'],
    availabilityStatus: 'available',
  },
];

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo listings in production environment.');
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in BACKEND/.env to run demo seeding.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  let demoOwner = await User.findOne({ email: DEMO_OWNER_EMAIL });
  if (!demoOwner) {
    demoOwner = await User.create({
      fullName: 'Bengaluru Demo Host',
      email: DEMO_OWNER_EMAIL,
      password: process.env.DEMO_OWNER_PASSWORD || 'DemoHost#2026!',
      role: 'owner',
      age: 32,
      isAgeConfirmed: true,
    });
  }

  for (const item of DEMO_LISTINGS) {
    await Property.findOneAndUpdate(
      { owner: demoOwner._id, title: item.title },
      { ...item, owner: demoOwner._id, isDeleted: false },
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log(`Seeded ${DEMO_LISTINGS.length} Bengaluru demo properties for development testing.`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
