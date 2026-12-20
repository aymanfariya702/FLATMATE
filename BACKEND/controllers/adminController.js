import mongoose from 'mongoose';
import {
  AdminActionLog,
  FlatmateProfile,
  Property,
  Report,
  User,
} from '../models/index.js';
import {
  PROPERTY_AVAILABILITY_STATUSES,
  REPORT_STATUSES,
} from '../utils/constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const recordAdminAction = async ({
  adminId,
  action,
  targetType,
  targetId,
  details = '',
}) => {
  await AdminActionLog.create({
    admin: adminId,
    action,
    targetType,
    targetId,
    details,
  });
};

/**
 * GET /api/admin/overview
 * Summary metrics and recent administrative audit logs.
 */
export const getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalProperties,
      activeListings,
      pendingReports,
      suspendedAccounts,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments(),
      Property.countDocuments({ isDeleted: false }),
      Property.countDocuments({
        isDeleted: false,
        availabilityStatus: 'available',
      }),
      Report.countDocuments({ status: 'pending' }),
      User.countDocuments({ accountStatus: 'suspended' }),
      AdminActionLog.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('admin', 'fullName email'),
    ]);

    return res.status(200).json({
      success: true,
      overview: {
        totalUsers,
        totalProperties,
        activeListings,
        pendingReports,
        suspendedAccounts,
      },
      recentLogs,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/users
 * Search, filter, and inspect registered users along with report counts.
 */
export const getAdminUsers = async (req, res, next) => {
  try {
    const {
      q = '',
      role = 'all',
      accountStatus = 'all',
      reportedOnly = 'false',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = {};

    if (typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }];
    }

    if (['seeker', 'owner', 'admin'].includes(role)) {
      filter.role = role;
    }

    if (['active', 'suspended', 'deactivated'].includes(accountStatus)) {
      filter.accountStatus = accountStatus;
    }

    const reportCountsAgg = await Report.aggregate([
      { $match: { targetType: 'user', reportedUser: { $ne: null } } },
      { $group: { _id: '$reportedUser', count: { $sum: 1 } } },
    ]);
    const reportCountMap = new Map(
      reportCountsAgg.map((row) => [row._id.toString(), row.count])
    );

    if (reportedOnly === 'true') {
      const reportedIds = reportCountsAgg.map((row) => row._id);
      filter._id = { $in: reportedIds };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    const enriched = users.map((userDoc) => ({
      ...userDoc.toJSON(),
      reportCount: reportCountMap.get(userDoc._id.toString()) || 0,
    }));

    return res.status(200).json({
      success: true,
      users: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/users/:id
 * Detailed account view + flatmate profile + reports filed against the user.
 */
export const getAdminUserDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [user, flatmateProfile, reportsAgainst] = await Promise.all([
      User.findById(id).select('-password'),
      FlatmateProfile.findOne({ user: id }),
      Report.find({ targetType: 'user', reportedUser: id })
        .sort({ createdAt: -1 })
        .populate('reporter', 'fullName email'),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({
      success: true,
      user,
      flatmateProfile: flatmateProfile || null,
      reportsAgainst,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/admin/users/:id/status
 * Suspend or reactivate a user account and record an audit log.
 */
export const updateUserAccountStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { accountStatus, reason = '' } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!['active', 'suspended'].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Account status must be active or suspended.',
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin account status.',
      });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be suspended via this endpoint.',
      });
    }

    const previousStatus = user.accountStatus;
    user.accountStatus = accountStatus;
    await user.save();

    await recordAdminAction({
      adminId: req.user._id,
      action:
        accountStatus === 'suspended' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      targetType: 'user',
      targetId: user._id,
      details: `${user.email}: ${previousStatus} -> ${accountStatus}${
        reason ? ` (${String(reason).trim()})` : ''
      }`,
    });

    return res.status(200).json({
      success: true,
      message:
        accountStatus === 'suspended'
          ? 'User account suspended.'
          : 'User account reactivated.',
      user,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/properties
 * View and filter property listings across the platform.
 */
export const getAdminProperties = async (req, res, next) => {
  try {
    const {
      q = '',
      availabilityStatus = 'all',
      propertyType = 'all',
      reportedOnly = 'false',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = { isDeleted: false };

    if (typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: regex }, { location: regex }, { address: regex }];
    }

    if (PROPERTY_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      filter.availabilityStatus = availabilityStatus;
    }

    if (['room', 'flat', 'pg'].includes(propertyType)) {
      filter.propertyType = propertyType;
    }

    const reportCountsAgg = await Report.aggregate([
      { $match: { targetType: 'property', reportedProperty: { $ne: null } } },
      { $group: { _id: '$reportedProperty', count: { $sum: 1 } } },
    ]);
    const reportCountMap = new Map(
      reportCountsAgg.map((row) => [row._id.toString(), row.count])
    );

    if (reportedOnly === 'true') {
      filter._id = { $in: reportCountsAgg.map((row) => row._id) };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [properties, totalCount] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'fullName email accountStatus')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Property.countDocuments(filter),
    ]);

    const enriched = properties.map((propDoc) => ({
      ...propDoc.toObject(),
      reportCount: reportCountMap.get(propDoc._id.toString()) || 0,
    }));

    return res.status(200).json({
      success: true,
      properties: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/admin/properties/:id/status
 * Change property availability status and record an audit log.
 */
export const updatePropertyStatusByAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { availabilityStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Property not found.' });
    }

    if (!PROPERTY_AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Availability status must be available, occupied, or inactive.',
      });
    }

    const property = await Property.findOne({ _id: id, isDeleted: false });
    if (!property) {
      return res
        .status(404)
        .json({ success: false, message: 'Property not found.' });
    }

    const previous = property.availabilityStatus;
    property.availabilityStatus = availabilityStatus;
    await property.save();

    await recordAdminAction({
      adminId: req.user._id,
      action: 'PROPERTY_STATUS_CHANGED',
      targetType: 'property',
      targetId: property._id,
      details: `"${property.title}": ${previous} -> ${availabilityStatus}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Property status updated.',
      property,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/admin/properties/:id
 * Removes an inappropriate or fraudulent listing (soft-delete) and records an audit log.
 */
export const removePropertyByAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Property not found.' });
    }

    const property = await Property.findOne({ _id: id, isDeleted: false });
    if (!property) {
      return res
        .status(404)
        .json({ success: false, message: 'Property not found.' });
    }

    property.isDeleted = true;
    property.availabilityStatus = 'inactive';
    await property.save();

    await recordAdminAction({
      adminId: req.user._id,
      action: 'PROPERTY_REMOVED',
      targetType: 'property',
      targetId: property._id,
      details: `Removed listing "${property.title}" (${property.location})`,
    });

    return res.status(200).json({
      success: true,
      message: 'Property listing removed.',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/admin/reports
 * View and filter reports by status, target type, and search keyword.
 */
export const getAdminReports = async (req, res, next) => {
  try {
    const {
      status = 'all',
      targetType = 'all',
      q = '',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = {};

    if (REPORT_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (['user', 'property'].includes(targetType)) {
      filter.targetType = targetType;
    }

    if (typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { description: regex },
        { supportingEvidence: regex },
        { internalNotes: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [reports, totalCount] = await Promise.all([
      Report.find(filter)
        .populate('reporter', 'fullName email role')
        .populate('reportedUser', 'fullName email role accountStatus')
        .populate('reportedProperty', 'title location availabilityStatus isDeleted')
        .populate('reviewedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Report.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      reports,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/admin/reports/:id
 * Update report status (pending, under_review, resolved, rejected), internal notes, and response.
 */
export const updateReportByAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, internalNotes, adminResponse } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(404)
        .json({ success: false, message: 'Report not found.' });
    }

    if (status && !REPORT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be pending, under_review, resolved, or rejected.',
      });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res
        .status(404)
        .json({ success: false, message: 'Report not found.' });
    }

    const previousStatus = report.status;
    if (status) report.status = status;
    if (internalNotes !== undefined) {
      report.internalNotes = String(internalNotes).trim();
    }
    if (adminResponse !== undefined) {
      report.adminResponse = String(adminResponse).trim();
    }
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    await report.save();

    await recordAdminAction({
      adminId: req.user._id,
      action: 'REPORT_UPDATED',
      targetType: 'report',
      targetId: report._id,
      details: `Report ${report.targetType} (${report.reason}): ${previousStatus} -> ${report.status}`,
    });

    const populated = await Report.findById(report._id)
      .populate('reporter', 'fullName email role')
      .populate('reportedUser', 'fullName email role accountStatus')
      .populate('reportedProperty', 'title location availabilityStatus isDeleted')
      .populate('reviewedBy', 'fullName email');

    return res.status(200).json({
      success: true,
      message: 'Report updated successfully.',
      report: populated,
    });
  } catch (error) {
    return next(error);
  }
};
