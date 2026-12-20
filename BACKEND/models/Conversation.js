import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
      ],
      validate: {
        validator: (users) => {
          if (!Array.isArray(users) || users.length !== 2) return false;
          return users[0].toString() !== users[1].toString();
        },
        message: 'A conversation must have exactly two distinct participants',
      },
    },
    // Canonical sorted key prevents duplicate 1-on-1 conversations between the same two users
    participantKey: {
      type: String,
      required: true,
      unique: true,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.pre('validate', function buildParticipantKey(next) {
  if (Array.isArray(this.participants) && this.participants.length === 2) {
    const sortedIds = this.participants.map((id) => id.toString()).sort();
    this.participantKey = `${sortedIds[0]}_${sortedIds[1]}`;
  }
  next();
});

conversationSchema.index({ participants: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
