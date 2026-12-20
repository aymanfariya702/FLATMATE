import mongoose from 'mongoose';
import { Property, Report, User } from '../models/index.js';
import { REPORT_REASONS, REPORT_TARGET_TYPES } from '../utils/constants.js';

/**
 * POST /api/reports
 * Submits a private safety report for a user or property listing.
 * Prevents duplicate active spam reports and never auto-suspends accounts.
 */
export const createReport = async (req, res, next) => {
  try {
    const {
      targetType,
      reportedUser,
      reportedProperty,
      reason,
      description,
      supportingEvidence = '',
    } = req.body;

    if (!REPORT_TARGET_TYPES.includes(targetType)) {
      return res.status(400).json({
        success: false,
        message: 'Report targetType must be user or property.',
      });
    }

    if (!REPORT_REASONS.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid report category.',
      });
    }

    const trimmedDescription =
      typeof description === 'string' ? description.trim() : '';
    if (trimmedDescription.length < 10 || trimmedDescription.length > 1500) {
      return res.status(400).json({
        success: false,
        message: 'Report description must be between 10 and 1500 characters.',
      });
    }

    const trimmedEvidence =
      typeof supportingEvidence === 'string' ? supportingEvidence.trim() : '';
    if (trimmedEvidence.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Supporting evidence cannot exceed 1000 characters.',
      });
    }

    if (targetType === 'user') {
      if (!reportedUser || !mongoose.isValidObjectId(reportedUser)) {
        return res.status(400).json({
          success: false,
          message: 'A valid reportedUser ID is required.',
        });
      }
      if (reportedUser === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'You cannot report your own account.',
        });
      }

      const targetUser = await User.findById(reportedUser).select('_id');
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          message: 'Reported user not found.',
        });
      }

      const existingActive = await Report.findOne({
        reporter: req.user._id,
        targetType: 'user',
        reportedUser,
        status: { $in: ['pending', 'under_review'] },
      });

      if (existingActive) {
        return res.status(409).json({
          success: false,
          message:
            'You already have an active report for this user. Our team is reviewing it.',
        });
      }
    }

    if (targetType === 'property') {
      if (!reportedProperty || !mongoose.isValidObjectId(reportedProperty)) {
        return res.status(400).json({
          success: false,
          message: 'A valid reportedProperty ID is required.',
        });
      }

      const targetProp = await Property.findOne({
        _id: reportedProperty,
        isDeleted: false,
      }).select('_id owner');

      if (!targetProp) {
        return res.status(404).json({
          success: false,
          message: 'Reported property not found.',
        });
      }

      if (targetProp.owner.toString() === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'You cannot report your own property listing.',
        });
      }

      const existingActive = await Report.findOne({
        reporter: req.user._id,
        targetType: 'property',
        reportedProperty,
        status: { $in: ['pending', 'under_review'] },
      });

      if (existingActive) {
        return res.status(409).json({
          success: false,
          message:
            'You already have an active report for this listing. Our team is reviewing it.',
        });
      }
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      reportedUser: targetType === 'user' ? reportedUser : null,
      reportedProperty: targetType === 'property' ? reportedProperty : null,
      reason,
      description: trimmedDescription,
      supportingEvidence: trimmedEvidence,
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      message:
        'Your report has been submitted privately for administrative review.',
      report: {
        id: report._id,
        status: report.status,
        createdAt: report.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          'You already have an active report for this item under review.',
      });
    }
    return next(error);
  }
};
