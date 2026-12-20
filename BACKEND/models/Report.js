import mongoose from 'mongoose';
import {
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from '../utils/constants.js';

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required'],
    },
    targetType: {
      type: String,
      enum: {
        values: REPORT_TARGET_TYPES,
        message: 'Report target type must be user or property',
      },
      required: [true, 'Target type is required'],
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reportedProperty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
    },
    reason: {
      type: String,
      enum: {
        values: REPORT_REASONS,
        message: 'Invalid report reason',
      },
      required: [true, 'Report reason is required'],
    },
    description: {
      type: String,
      required: [true, 'Please provide details about the issue'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    supportingEvidence: {
      type: String,
      trim: true,
      maxlength: [1000, 'Supporting evidence cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: REPORT_STATUSES,
        message: 'Invalid report status',
      },
      default: 'pending',
    },
    adminResponse: {
      type: String,
      trim: true,
      maxlength: [1000, 'Admin response cannot exceed 1000 characters'],
      default: '',
    },
    internalNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Internal admin notes cannot exceed 2000 characters'],
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.pre('validate', function validateReportTarget(next) {
  if (this.targetType === 'user') {
    if (!this.reportedUser) {
      return next(new Error('reportedUser is required when targetType is user'));
    }
    if (this.reportedProperty) {
      return next(new Error('reportedProperty must be empty when targetType is user'));
    }
    if (this.reporter && this.reportedUser.toString() === this.reporter.toString()) {
      return next(new Error('You cannot report your own account'));
    }
  }

  if (this.targetType === 'property') {
    if (!this.reportedProperty) {
      return next(new Error('reportedProperty is required when targetType is property'));
    }
    if (this.reportedUser) {
      return next(new Error('reportedUser must be empty when targetType is property'));
    }
  }

  return next();
});

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1 });
reportSchema.index({ reportedUser: 1 });
reportSchema.index({ reportedProperty: 1 });
reportSchema.index(
  { reporter: 1, reportedUser: 1 },
  {
    unique: true,
    partialFilterExpression: {
      targetType: 'user',
      status: { $in: ['pending', 'under_review'] },
    },
  }
);
reportSchema.index(
  { reporter: 1, reportedProperty: 1 },
  {
    unique: true,
    partialFilterExpression: {
      targetType: 'property',
      status: { $in: ['pending', 'under_review'] },
    },
  }
);

const Report = mongoose.model('Report', reportSchema);

export default Report;
