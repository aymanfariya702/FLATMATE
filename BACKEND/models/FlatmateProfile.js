import mongoose from 'mongoose';
import {
  CLEANLINESS_PREFERENCES,
  FOOD_PREFERENCES,
  SLEEPING_SCHEDULES,
  SMOKING_PREFERENCES,
  WORK_OR_STUDY_STATUSES,
} from '../utils/constants.js';

const flatmateProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    preferredLocations: {
      type: [String],
      required: [true, 'At least one preferred Bengaluru location is required'],
      set: (locations) =>
        Array.isArray(locations)
          ? [...new Set(locations.map((loc) => String(loc).trim()).filter(Boolean))]
          : [],
      validate: {
        validator: (locations) => Array.isArray(locations) && locations.length > 0,
        message: 'Please select at least one preferred Bengaluru location',
      },
    },
    minBudget: {
      type: Number,
      required: [true, 'Minimum monthly budget is required'],
      min: [1000, 'Minimum budget must be at least ₹1,000'],
    },
    maxBudget: {
      type: Number,
      required: [true, 'Maximum monthly budget is required'],
      min: [1000, 'Maximum budget must be at least ₹1,000'],
      validate: {
        validator: function validateBudgetRange(value) {
          return this.minBudget == null || value >= this.minBudget;
        },
        message: 'Maximum budget must be greater than or equal to minimum budget',
      },
    },
    foodPreference: {
      type: String,
      enum: {
        values: FOOD_PREFERENCES,
        message: 'Invalid food preference value',
      },
      required: [true, 'Food preference is required'],
    },
    smokingPreference: {
      type: String,
      enum: {
        values: SMOKING_PREFERENCES,
        message: 'Invalid smoking preference value',
      },
      required: [true, 'Smoking preference is required'],
    },
    sleepingSchedule: {
      type: String,
      enum: {
        values: SLEEPING_SCHEDULES,
        message: 'Invalid sleeping schedule value',
      },
      required: [true, 'Sleeping schedule is required'],
    },
    workOrStudyStatus: {
      type: String,
      enum: {
        values: WORK_OR_STUDY_STATUSES,
        message: 'Invalid working/studying status value',
      },
      required: [true, 'Working or studying status is required'],
    },
    occupation: {
      type: String,
      required: [true, 'Occupation or course details are required'],
      trim: true,
      maxlength: [120, 'Occupation cannot exceed 120 characters'],
    },
    cleanlinessPreference: {
      type: String,
      enum: {
        values: CLEANLINESS_PREFERENCES,
        message: 'Invalid cleanliness preference value',
      },
      required: [true, 'Cleanliness preference is required'],
    },
    preferredMoveInDate: {
      type: Date,
      required: [true, 'Preferred move-in date is required'],
    },
    aboutMe: {
      type: String,
      trim: true,
      maxlength: [1000, 'About me cannot exceed 1000 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

flatmateProfileSchema.index({ preferredLocations: 1 });
flatmateProfileSchema.index({ minBudget: 1, maxBudget: 1 });
flatmateProfileSchema.index({ preferredMoveInDate: 1 });
flatmateProfileSchema.index({
  isActive: 1,
  foodPreference: 1,
  smokingPreference: 1,
  sleepingSchedule: 1,
  cleanlinessPreference: 1,
});

const FlatmateProfile = mongoose.model('FlatmateProfile', flatmateProfileSchema);

export default FlatmateProfile;
