import mongoose from 'mongoose';
import { FlatmateProfile, User } from '../models/index.js';
import {
  CLEANLINESS_PREFERENCES,
  FOOD_PREFERENCES,
  SLEEPING_SCHEDULES,
  SMOKING_PREFERENCES,
  WORK_OR_STUDY_STATUSES,
} from '../utils/constants.js';

const parseLocations = (input) => {
  if (Array.isArray(input)) {
    return [...new Set(input.map((v) => String(v).trim()).filter(Boolean))];
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return [...new Set(parsed.map((v) => String(v).trim()).filter(Boolean))];
        }
      } catch {
        return [];
      }
    }
    return [...new Set(trimmed.split(',').map((v) => v.trim()).filter(Boolean))];
  }
  return [];
};

const formatPrivateProfileUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  age: user.age,
  profilePhoto: user.profilePhoto,
  role: user.role,
  createdAt: user.createdAt,
});

const formatPublicProfileUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  age: user.age,
  profilePhoto: user.profilePhoto,
  role: user.role,
  createdAt: user.createdAt,
});

/**
 * GET /api/profile/me
 * Returns the authenticated user's basic account details and flatmate preference profile.
 */
export const getMyProfile = async (req, res, next) => {
  try {
    const profile = await FlatmateProfile.findOne({ user: req.user._id });

    return res.status(200).json({
      success: true,
      user: formatPrivateProfileUser(req.user),
      profile: profile || null,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/profile/me
 * Creates or updates the authenticated user's profile and flatmate preferences.
 */
export const upsertMyProfile = async (req, res, next) => {
  try {
    const {
      fullName,
      age,
      workOrStudyStatus,
      occupation,
      aboutMe,
      preferredLocations,
      minBudget,
      maxBudget,
      foodPreference,
      smokingPreference,
      sleepingSchedule,
      cleanlinessPreference,
      preferredMoveInDate,
      isActive,
    } = req.body;

    const trimmedName = typeof fullName === 'string' ? fullName.trim() : '';
    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters long.',
      });
    }

    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 18 || numericAge > 100) {
      return res.status(400).json({
        success: false,
        message: 'Age must be a whole number between 18 and 100.',
      });
    }

    const parsedLocations = parseLocations(preferredLocations);
    if (parsedLocations.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one preferred Bengaluru area.',
      });
    }

    const minB = Number(minBudget);
    const maxB = Number(maxBudget);
    if (Number.isNaN(minB) || minB < 1000) {
      return res.status(400).json({
        success: false,
        message: 'Minimum monthly budget must be at least ₹1,000.',
      });
    }
    if (Number.isNaN(maxB) || maxB < minB) {
      return res.status(400).json({
        success: false,
        message: 'Maximum monthly budget must be greater than or equal to minimum budget.',
      });
    }

    if (!WORK_OR_STUDY_STATUSES.includes(workOrStudyStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Please choose a valid occupation status.',
      });
    }

    const trimmedOccupation =
      typeof occupation === 'string' ? occupation.trim() : '';
    if (!trimmedOccupation) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your occupation or course details.',
      });
    }

    if (!FOOD_PREFERENCES.includes(foodPreference)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid food preference.',
      });
    }

    if (!SMOKING_PREFERENCES.includes(smokingPreference)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid smoking preference.',
      });
    }

    if (!SLEEPING_SCHEDULES.includes(sleepingSchedule)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid sleeping schedule.',
      });
    }

    if (!CLEANLINESS_PREFERENCES.includes(cleanlinessPreference)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid cleanliness preference.',
      });
    }

    const moveInDate = new Date(preferredMoveInDate);
    if (!preferredMoveInDate || Number.isNaN(moveInDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid preferred move-in date.',
      });
    }

    const userUpdate = {
      fullName: trimmedName,
      age: numericAge,
    };

    if (req.file) {
      userUpdate.profilePhoto = `/uploads/avatars/${req.file.filename}`;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      userUpdate,
      { new: true, runValidators: true }
    ).select('-password');

    const profileUpdate = {
      user: req.user._id,
      preferredLocations: parsedLocations,
      minBudget: minB,
      maxBudget: maxB,
      foodPreference,
      smokingPreference,
      sleepingSchedule,
      workOrStudyStatus,
      occupation: trimmedOccupation,
      cleanlinessPreference,
      preferredMoveInDate: moveInDate,
      aboutMe: typeof aboutMe === 'string' ? aboutMe.trim() : '',
    };

    if (isActive !== undefined) {
      profileUpdate.isActive = isActive === true || isActive === 'true';
    }

    const updatedProfile = await FlatmateProfile.findOneAndUpdate(
      { user: req.user._id },
      profileUpdate,
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Profile saved successfully.',
      user: formatPrivateProfileUser(updatedUser),
      profile: updatedProfile,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage =
        Object.values(error.errors)[0]?.message || 'Invalid profile data.';
      return res.status(400).json({
        success: false,
        message: firstMessage,
      });
    }
    return next(error);
  }
};

/**
 * GET /api/profile/:userId
 * Public profile view — personal contact details (email, phone) are never exposed.
 */
export const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    const user = await User.findOne({
      _id: userId,
      accountStatus: 'active',
    }).select('fullName age profilePhoto role createdAt');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    const profile = await FlatmateProfile.findOne({
      user: user._id,
      isActive: true,
    });

    return res.status(200).json({
      success: true,
      user: formatPublicProfileUser(user),
      profile: profile || null,
    });
  } catch (error) {
    return next(error);
  }
};
