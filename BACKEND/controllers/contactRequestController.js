import mongoose from 'mongoose';
import { ContactRequest, Conversation, Property, User } from '../models/index.js';

/**
 * POST /api/contact-requests
 * Sends a flatmate connection request or property inquiry without exposing private info.
 */
export const sendContactRequest = async (req, res, next) => {
  try {
    const { propertyId, receiverId, message = '' } = req.body;
    let targetReceiverId = receiverId;
    let propertyRef = null;

    if (propertyId) {
      if (!mongoose.isValidObjectId(propertyId)) {
        return res.status(404).json({
          success: false,
          message: 'Property not found.',
        });
      }

      const property = await Property.findOne({
        _id: propertyId,
        isDeleted: false,
        availabilityStatus: 'available',
      });

      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property is unavailable or no longer listed.',
        });
      }

      targetReceiverId = property.owner.toString();
      propertyRef = property._id;
    }

    if (!targetReceiverId || !mongoose.isValidObjectId(targetReceiverId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid recipient is required.',
      });
    }

    if (targetReceiverId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send a connection request to yourself.',
      });
    }

    const recipientUser = await User.findOne({
      _id: targetReceiverId,
      accountStatus: 'active',
    }).select('_id');

    if (!recipientUser) {
      return res.status(404).json({
        success: false,
        message: 'Recipient account is unavailable.',
      });
    }

    const existingActive = await ContactRequest.findOne({
      $or: [
        { sender: req.user._id, receiver: targetReceiverId },
        { sender: targetReceiverId, receiver: req.user._id },
      ],
      status: { $in: ['pending', 'accepted'] },
    });

    if (existingActive) {
      const msg =
        existingActive.status === 'accepted'
          ? 'You are already connected with this user.'
          : 'A connection request is already pending between you and this user.';
      return res.status(409).json({
        success: false,
        message: msg,
      });
    }

    const trimmedMessage = typeof message === 'string' ? message.trim() : '';

    const requestDoc = await ContactRequest.create({
      sender: req.user._id,
      receiver: targetReceiverId,
      property: propertyRef,
      message: trimmedMessage,
    });

    const populated = await ContactRequest.findById(requestDoc._id)
      .populate('sender', 'fullName profilePhoto role')
      .populate('receiver', 'fullName profilePhoto role')
      .populate('property', 'title location monthlyRent');

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${targetReceiverId}`).emit('connection:new_request', {
        request: populated,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Connection request sent.',
      contactRequest: populated,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A pending connection request already exists.',
      });
    }
    return next(error);
  }
};

/**
 * GET /api/contact-requests
 * Lists incoming pending requests, outgoing pending requests, and accepted connections.
 */
export const getMyContactRequests = async (req, res, next) => {
  try {
    const userId = req.user._id.toString();

    const allDocs = await ContactRequest.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
      status: { $in: ['pending', 'accepted'] },
    })
      .sort({ updatedAt: -1 })
      .populate('sender', 'fullName profilePhoto role accountStatus')
      .populate('receiver', 'fullName profilePhoto role accountStatus')
      .populate('property', 'title location monthlyRent');

    const incomingPending = [];
    const outgoingPending = [];
    const acceptedConnections = [];
    const seenPeers = new Set();

    for (const doc of allDocs) {
      if (
        !doc.sender ||
        !doc.receiver ||
        doc.sender.accountStatus !== 'active' ||
        doc.receiver.accountStatus !== 'active'
      ) {
        continue;
      }

      const isSender = doc.sender._id.toString() === userId;
      const peer = isSender ? doc.receiver : doc.sender;

      if (doc.status === 'pending') {
        if (isSender) outgoingPending.push(doc);
        else incomingPending.push(doc);
      } else if (doc.status === 'accepted') {
        const peerId = peer._id.toString();
        if (!seenPeers.has(peerId)) {
          seenPeers.add(peerId);
          acceptedConnections.push({
            requestId: doc._id,
            user: {
              id: peer._id,
              fullName: peer.fullName,
              profilePhoto: peer.profilePhoto,
              role: peer.role,
            },
            connectedAt: doc.updatedAt,
          });
        }
      }
    }

    const conversations = await Conversation.find({
      participants: req.user._id,
    }).select('_id participants');

    const convByPeer = new Map();
    for (const conv of conversations) {
      const other = conv.participants.find((p) => p.toString() !== userId);
      if (other) convByPeer.set(other.toString(), conv._id.toString());
    }

    const acceptedWithConv = acceptedConnections.map((conn) => ({
      ...conn,
      conversationId: convByPeer.get(conn.user.id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      incomingPending,
      outgoingPending,
      acceptedConnections: acceptedWithConv,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/contact-requests/received
 * Returns contact requests received by the authenticated user (used by Owner Dashboard).
 */
export const getReceivedContactRequests = async (req, res, next) => {
  try {
    const requests = await ContactRequest.find({ receiver: req.user._id })
      .sort({ createdAt: -1 })
      .populate('sender', 'fullName profilePhoto role')
      .populate('property', 'title location monthlyRent');

    return res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/contact-requests/:id/respond
 * Allows the recipient to accept or reject a pending connection request.
 */
export const respondToContactRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Connection request not found.',
      });
    }

    if (!['accept', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be either accept or reject.',
      });
    }

    const requestDoc = await ContactRequest.findById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Connection request not found.',
      });
    }

    if (requestDoc.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the recipient can respond to this connection request.',
      });
    }

    if (requestDoc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `This request has already been ${requestDoc.status}.`,
      });
    }

    requestDoc.status = action === 'accept' ? 'accepted' : 'rejected';
    await requestDoc.save();

    let conversation = null;
    if (requestDoc.status === 'accepted') {
      const sortedIds = [
        requestDoc.sender.toString(),
        requestDoc.receiver.toString(),
      ].sort();
      const participantKey = `${sortedIds[0]}_${sortedIds[1]}`;

      conversation = await Conversation.findOneAndUpdate(
        { participantKey },
        {
          $setOnInsert: {
            participants: [requestDoc.sender, requestDoc.receiver],
            participantKey,
          },
        },
        { upsert: true, new: true }
      );
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${requestDoc.sender.toString()}`).emit('connection:updated', {
        requestId: requestDoc._id,
        status: requestDoc.status,
        conversationId: conversation?._id || null,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        requestDoc.status === 'accepted'
          ? 'Connection request accepted. You can now start chatting.'
          : 'Connection request rejected.',
      contactRequest: requestDoc,
      conversationId: conversation?._id || null,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/contact-requests/:id
 * Allows the sender to cancel a pending request.
 */
export const cancelContactRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Connection request not found.',
      });
    }

    const requestDoc = await ContactRequest.findById(id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Connection request not found.',
      });
    }

    if (requestDoc.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel requests that you sent.',
      });
    }

    if (requestDoc.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending requests can be cancelled.',
      });
    }

    requestDoc.status = 'cancelled';
    await requestDoc.save();

    return res.status(200).json({
      success: true,
      message: 'Connection request cancelled.',
    });
  } catch (error) {
    return next(error);
  }
};
