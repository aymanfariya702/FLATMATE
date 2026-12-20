import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ACCOUNT_STATUSES, USER_ROLES } from '../utils/constants.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(\+91[\s-]?)?[6-9]\d{9}$/;

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || PHONE_REGEX.test(value),
        message: 'Please provide a valid Indian mobile number',
      },
    },
    profilePhoto: {
      type: String,
      trim: true,
      default: '',
    },
    age: {
      type: Number,
      min: [18, 'You must be at least 18 years old'],
      max: [100, 'Please enter a valid age'],
      default: null,
    },
    isAgeConfirmed: {
      type: Boolean,
      required: [true, 'Age confirmation (18+) is required'],
      validate: {
        validator: (value) => value === true,
        message: 'You must confirm that you are at least 18 years old',
      },
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be seeker, owner, or admin',
      },
      default: 'seeker',
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message: 'Account status must be active, suspended, or deactivated',
      },
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, accountStatus: 1 });

// Hash password before saving whenever it is new or modified
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (error) {
    return next(error);
  }
});

// Compare plain-text login candidate with stored bcrypt hash
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never serialize password hashes in API JSON responses
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

export default User;
