import mongoose from 'mongoose';

const savedPropertySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property reference is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent the same user from saving the same property more than once
savedPropertySchema.index({ user: 1, property: 1 }, { unique: true });
savedPropertySchema.index({ user: 1, createdAt: -1 });

const SavedProperty = mongoose.model('SavedProperty', savedPropertySchema);

export default SavedProperty;
