import mongoose from 'mongoose';
import { CONTACT_REQUEST_STATUSES } from '../utils/constants.js';

const contactRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender reference is required'],
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Receiver reference is required'],
      validate: {
        validator: function validateReceiver(value) {
          return !this.sender || value.toString() !== this.sender.toString();
        },
        message: 'You cannot send a contact request to yourself',
      },
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Intro message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: CONTACT_REQUEST_STATUSES,
        message: 'Status must be pending, accepted, rejected, or cancelled',
      },
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate pending contact requests between the same sender and receiver
contactRequestSchema.index(
  { sender: 1, receiver: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' },
  }
);
contactRequestSchema.index({ receiver: 1, status: 1, createdAt: -1 });

const ContactRequest = mongoose.model('ContactRequest', contactRequestSchema);

export default ContactRequest;
