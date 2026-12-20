import mongoose from 'mongoose';
import {
  FURNISHING_STATUSES,
  PROPERTY_AVAILABILITY_STATUSES,
  PROPERTY_TYPES,
} from '../utils/constants.js';

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Property owner reference is required'],
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: [5, 'Property title must be at least 5 characters'],
      maxlength: [150, 'Property title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
      minlength: [20, 'Property description must be at least 20 characters'],
      maxlength: [3000, 'Property description cannot exceed 3000 characters'],
    },
    propertyType: {
      type: String,
      enum: {
        values: PROPERTY_TYPES,
        message: 'Property type must be room, flat, or pg',
      },
      required: [true, 'Property type is required'],
    },
    location: {
      type: String,
      required: [true, 'Bengaluru locality/location is required'],
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    address: {
      type: String,
      required: [true, 'Property address is required'],
      trim: true,
      maxlength: [300, 'Address cannot exceed 300 characters'],
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: [500, 'Monthly rent must be at least ₹500'],
    },
    deposit: {
      type: Number,
      required: [true, 'Security deposit is required'],
      min: [0, 'Deposit cannot be negative'],
    },
    bedrooms: {
      type: Number,
      required: [true, 'Number of bedrooms is required'],
      min: [0, 'Bedrooms cannot be negative'],
      max: [20, 'Bedrooms cannot exceed 20'],
    },
    furnishingStatus: {
      type: String,
      enum: {
        values: FURNISHING_STATUSES,
        message: 'Furnishing status must be furnished, semi_furnished, or unfurnished',
      },
      default: 'semi_furnished',
    },
    amenities: {
      type: [String],
      default: [],
      set: (items) =>
        Array.isArray(items)
          ? [...new Set(items.map((item) => String(item).trim()).filter(Boolean))]
          : [],
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (urls) => urls.length <= 15,
        message: 'You can upload up to 15 property images',
      },
    },
    availabilityStatus: {
      type: String,
      enum: {
        values: PROPERTY_AVAILABILITY_STATUSES,
        message: 'Availability status must be available, occupied, or inactive',
      },
      default: 'available',
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({ owner: 1, isDeleted: 1, createdAt: -1 });
propertySchema.index({
  isDeleted: 1,
  availabilityStatus: 1,
  location: 1,
  propertyType: 1,
  furnishingStatus: 1,
  monthlyRent: 1,
});
propertySchema.index({
  title: 'text',
  description: 'text',
  location: 'text',
  address: 'text',
});

const Property = mongoose.model('Property', propertySchema);

export default Property;
