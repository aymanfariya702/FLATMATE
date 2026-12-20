import mongoose from 'mongoose';

const savedFlatmateSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    flatmate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FlatmateProfile',
      required: [true, 'Flatmate profile reference is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent the same user from saving the same flatmate profile more than once
savedFlatmateSchema.index({ user: 1, flatmate: 1 }, { unique: true });
savedFlatmateSchema.index({ user: 1, createdAt: -1 });

const SavedFlatmate = mongoose.model('SavedFlatmate', savedFlatmateSchema);

export default SavedFlatmate;
