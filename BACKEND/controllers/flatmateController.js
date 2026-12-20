import mongoose from 'mongoose';
import {
  ContactRequest,
  FlatmateProfile,
  SavedFlatmate,
  User,
} from '../models/index.js';
import {
  CLEANLINESS_PREFERENCES,
  FOOD_PREFERENCES,
  SLEEPING_SCHEDULES,
  SMOKING_PREFERENCES,
  WORK_OR_STUDY_STATUSES,
} from '../utils/constants.js';
import { calculateFlatmateCompatibility } from '../utils/flatmateMatcher.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatPublicFlatmate = (profileDoc, compatibility = null) => {
  const userDoc = profileDoc.user;
  const fullName = userDoc?.fullName || '';
  const firstName = fullName.split(' ')[0] || 'Member';

  return {
    profileId: profileDoc._id,
    userId: userDoc?._id,
    firstName,
    fullName,
    profilePhoto: userDoc?.profilePhoto || '',
    age: userDoc?.age || null,
    workOrStudyStatus: profileDoc.workOrStudyStatus,
    occupation: profileDoc.occupation,
    preferredLocations: profileDoc.preferredLocations,
    minBudget: profileDoc.minBudget,
    maxBudget: profileDoc.maxBudget,
    foodPreference: profileDoc.foodPreference,
    smokingPreference: profileDoc.smokingPreference,
    sleepingSchedule: profileDoc.sleepingSchedule,
    cleanlinessPreference: profileDoc.cleanlinessPreference,
    preferredMoveInDate: profileDoc.preferredMoveInDate,
    aboutMe: profileDoc.aboutMe || '',
    compatibility,
    createdAt: profileDoc.createdAt,
  };
};

/**
 * GET /api/flatmates
 * Fetches active flatmate profiles from MongoDB, excluding the current user and
 * suspended/inactive accounts. Computes real preference-based compatibility scores
 * when the logged-in viewer has a FlatmateProfile.
 */
export const getFlatmates = async (req, res, next) => {
  try {
    const {
      q,
      location,
      minBudget,
      maxBudget,
      occupation,
      foodPreference,
      smokingPreference,
      sleepingSchedule,
      cleanlinessPreference,
      moveInBy,
      sort = 'compatibility',
      page = 1,
      limit = 9,
    } = req.query;

    const activeUsersQuery = { accountStatus: 'active' };
    if (req.user) {
      activeUsersQuery._id = { $ne: req.user._id };
    }
    const activeUsers = await User.find(activeUsersQuery).select('_id');
    const activeUserIds = activeUsers.map((u) => u._id);

    const filter = {
      isActive: true,
      user: { $in: activeUserIds },
    };

    if (
      typeof location === 'string' &&
      location.trim() &&
      !['all', 'all bengaluru', 'bengaluru'].includes(location.trim().toLowerCase())
    ) {
      filter.preferredLocations = new RegExp(escapeRegex(location.trim()), 'i');
    }

    if (minBudget !== undefined && minBudget !== '') {
      const minB = Number(minBudget);
      if (!Number.isNaN(minB) && minB > 0) {
        filter.maxBudget = { $gte: minB };
      }
    }

    if (maxBudget !== undefined && maxBudget !== '') {
      const maxB = Number(maxBudget);
      if (!Number.isNaN(maxB) && maxB > 0) {
        filter.minBudget = { $lte: maxB };
      }
    }

    if (
      typeof occupation === 'string' &&
      WORK_OR_STUDY_STATUSES.includes(occupation)
    ) {
      filter.workOrStudyStatus = occupation;
    }

    if (
      typeof foodPreference === 'string' &&
      FOOD_PREFERENCES.includes(foodPreference)
    ) {
      filter.foodPreference = foodPreference;
    }

    if (
      typeof smokingPreference === 'string' &&
      SMOKING_PREFERENCES.includes(smokingPreference)
    ) {
      filter.smokingPreference = smokingPreference;
    }

    if (
      typeof sleepingSchedule === 'string' &&
      SLEEPING_SCHEDULES.includes(sleepingSchedule)
    ) {
      filter.sleepingSchedule = sleepingSchedule;
    }

    if (
      typeof cleanlinessPreference === 'string' &&
      CLEANLINESS_PREFERENCES.includes(cleanlinessPreference)
    ) {
      filter.cleanlinessPreference = cleanlinessPreference;
    }

    if (typeof moveInBy === 'string' && moveInBy.trim()) {
      const targetDate = new Date(moveInBy);
      if (!Number.isNaN(targetDate.getTime())) {
        filter.preferredMoveInDate = { $lte: targetDate };
      }
    }

    if (typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { occupation: regex },
        { aboutMe: regex },
        { preferredLocations: regex },
      ];
    }

    let viewerProfile = null;
    if (req.user) {
      viewerProfile = await FlatmateProfile.findOne({ user: req.user._id });
    }

    const candidates = await FlatmateProfile.find(filter)
      .populate('user', 'fullName profilePhoto age accountStatus')
      .sort({ createdAt: -1 });

    let formatted = candidates
      .filter((doc) => doc.user && doc.user.accountStatus === 'active')
      .map((doc) => {
        const compatibility = viewerProfile
          ? calculateFlatmateCompatibility(viewerProfile, doc)
          : null;
        return formatPublicFlatmate(doc, compatibility);
      });

    if (sort === 'compatibility' && viewerProfile) {
      formatted.sort(
        (a, b) =>
          (b.compatibility?.overallPercentage ?? -1) -
          (a.compatibility?.overallPercentage ?? -1)
      );
    } else if (sort === 'budget_asc') {
      formatted.sort((a, b) => a.minBudget - b.minBudget);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 9));
    const totalCount = formatted.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / limitNum));
    const paginated = formatted.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.status(200).json({
      success: true,
      viewerHasProfile: Boolean(viewerProfile),
      flatmates: paginated,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/flatmates/saved
 * Returns saved flatmate profiles for the authenticated user.
 */
export const getSavedFlatmates = async (req, res, next) => {
  try {
    const [savedDocs, viewerProfile] = await Promise.all([
      SavedFlatmate.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .populate({
          path: 'flatmate',
          match: { isActive: true },
          populate: {
            path: 'user',
            match: { accountStatus: 'active' },
            select: 'fullName profilePhoto age accountStatus',
          },
        }),
      FlatmateProfile.findOne({ user: req.user._id }),
    ]);

    const flatmates = savedDocs
      .filter((doc) => doc.flatmate && doc.flatmate.user)
      .map((doc) => {
        const compatibility = viewerProfile
          ? calculateFlatmateCompatibility(viewerProfile, doc.flatmate)
          : null;
        return formatPublicFlatmate(doc.flatmate, compatibility);
      });

    return res.status(200).json({
      success: true,
      flatmates,
      savedProfileIds: flatmates.map((item) => item.profileId.toString()),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/flatmates/:profileId/save
 */
export const saveFlatmateProfile = async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId)) {
      return res.status(404).json({
        success: false,
        message: 'Flatmate profile not found.',
      });
    }

    const profile = await FlatmateProfile.findOne({
      _id: profileId,
      isActive: true,
    }).populate('user', 'accountStatus');

    if (!profile || profile.user?.accountStatus !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Flatmate profile is unavailable.',
      });
    }

    if (profile.user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot save your own flatmate profile.',
      });
    }

    await SavedFlatmate.findOneAndUpdate(
      { user: req.user._id, flatmate: profile._id },
      { user: req.user._id, flatmate: profile._id },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Flatmate profile saved.',
      profileId: profile._id,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/flatmates/:profileId/save
 */
export const unsaveFlatmateProfile = async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId)) {
      return res.status(404).json({
        success: false,
        message: 'Flatmate profile not found.',
      });
    }

    await SavedFlatmate.deleteOne({ user: req.user._id, flatmate: profileId });

    return res.status(200).json({
      success: true,
      message: 'Flatmate profile removed from saved list.',
      profileId,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/flatmates/:profileId
 * Returns complete public flatmate profile + real compatibility breakdown.
 */
export const getFlatmateById = async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId)) {
      return res.status(404).json({
        success: false,
        message: 'Flatmate profile not found.',
      });
    }

    const profile = await FlatmateProfile.findOne({
      _id: profileId,
      isActive: true,
    }).populate('user', 'fullName profilePhoto age accountStatus');

    if (!profile || profile.user?.accountStatus !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Flatmate profile not found or inactive.',
      });
    }

    const isOwnProfile =
      req.user && profile.user._id.toString() === req.user._id.toString();

    let compatibility = null;
    let viewerHasProfile = false;
    let connectionStatus = null;
    let isSaved = false;

    if (req.user && !isOwnProfile) {
      const [viewerProfile, contactReq, savedDoc] = await Promise.all([
        FlatmateProfile.findOne({ user: req.user._id }),
        ContactRequest.findOne({
          $or: [
            { sender: req.user._id, receiver: profile.user._id },
            { sender: profile.user._id, receiver: req.user._id },
          ],
          status: { $in: ['pending', 'accepted'] },
        }).sort({ createdAt: -1 }),
        SavedFlatmate.findOne({ user: req.user._id, flatmate: profile._id }),
      ]);

      viewerHasProfile = Boolean(viewerProfile);
      if (viewerProfile) {
        compatibility = calculateFlatmateCompatibility(viewerProfile, profile);
      }
      if (contactReq) {
        connectionStatus = {
          id: contactReq._id,
          status: contactReq.status,
          direction:
            contactReq.sender.toString() === req.user._id.toString()
              ? 'sent'
              : 'received',
        };
      }
      isSaved = Boolean(savedDoc);
    }

    return res.status(200).json({
      success: true,
      viewerHasProfile,
      isOwnProfile: Boolean(isOwnProfile),
      isSaved,
      connectionStatus,
      flatmate: formatPublicFlatmate(profile, compatibility),
    });
  } catch (error) {
    return next(error);
  }
};
