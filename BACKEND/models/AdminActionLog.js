import mongoose from 'mongoose';

const adminActionLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Admin reference is required'],
    },
    action: {
      type: String,
      required: [true, 'Action name is required'],
      trim: true,
    },
    targetType: {
      type: String,
      enum: ['user', 'property', 'report'],
      required: [true, 'Target type is required'],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Target ID is required'],
    },
    details: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

adminActionLogSchema.index({ createdAt: -1 });
adminActionLogSchema.index({ admin: 1, createdAt: -1 });

const AdminActionLog = mongoose.model('AdminActionLog', adminActionLogSchema);

export default AdminActionLog;
