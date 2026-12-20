import mongoose from 'mongoose';
import {
  ContactRequest,
  Conversation,
  Message,
  User,
} from '../models/index.js';

const buildParticipantKey = (idA, idB) => {
  const sorted = [idA.toString(), idB.toString()].sort();
  return `${sorted[0]}_${sorted[1]}`;
};

const isParticipant = (conversation, userId) =>
  conversation.participants.some(
    (p) => (p?._id || p).toString() === userId.toString()
  );

/**
 * GET /api/chat/conversations
 * Lists conversations for the authenticated user along with unread counts.
 */
export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({ participants: userId })
      .sort({ updatedAt: -1 })
      .populate('participants', 'fullName profilePhoto role accountStatus')
      .populate('lastMessage', 'content sender receiver readStatus createdAt');

    const unreadAgg = await Message.aggregate([
      {
        $match: {
          receiver: userId,
          readStatus: false,
        },
      },
      {
        $group: {
          _id: '$conversation',
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadMap = new Map(
      unreadAgg.map((entry) => [entry._id.toString(), entry.count])
    );

    const formatted = conversations.map((conv) => {
      const otherUser = conv.participants.find(
        (p) => p._id.toString() !== userId.toString()
      );
      return {
        _id: conv._id,
        participant: otherUser
          ? {
              id: otherUser._id,
              fullName: otherUser.fullName,
              profilePhoto: otherUser.profilePhoto,
              role: otherUser.role,
              accountStatus: otherUser.accountStatus,
            }
          : null,
        lastMessage: conv.lastMessage || null,
        unreadCount: unreadMap.get(conv._id.toString()) || 0,
        updatedAt: conv.updatedAt,
      };
    });

    const totalUnread = formatted.reduce((sum, c) => sum + c.unreadCount, 0);

    return res.status(200).json({
      success: true,
      totalUnread,
      conversations: formatted,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/chat/conversations
 * Starts or returns a 1-on-1 conversation with an accepted connection.
 */
export const startOrGetConversation = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    const userId = req.user._id.toString();

    if (!participantId || !mongoose.isValidObjectId(participantId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid recipient user ID is required.',
      });
    }

    if (participantId === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot start a conversation with yourself.',
      });
    }

    const peerUser = await User.findOne({
      _id: participantId,
      accountStatus: 'active',
    }).select('fullName profilePhoto role');

    if (!peerUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found or account is inactive.',
      });
    }

    const participantKey = buildParticipantKey(userId, participantId);
    let conversation = await Conversation.findOne({ participantKey });

    if (!conversation) {
      const acceptedConnection = await ContactRequest.findOne({
        $or: [
          { sender: userId, receiver: participantId },
          { sender: participantId, receiver: userId },
        ],
        status: 'accepted',
      });

      if (!acceptedConnection) {
        return res.status(403).json({
          success: false,
          message:
            'You can only start a conversation after a connection request is accepted.',
        });
      }

      conversation = await Conversation.create({
        participants: [req.user._id, peerUser._id],
        participantKey,
      });
    }

    return res.status(200).json({
      success: true,
      conversation: {
        _id: conversation._id,
        participant: {
          id: peerUser._id,
          fullName: peerUser.fullName,
          profilePhoto: peerUser.profilePhoto,
          role: peerUser.role,
        },
        updatedAt: conversation.updatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/chat/conversations/:id/messages
 * Fetches message history for a conversation and marks incoming messages as read.
 * Strictly verifies that the authenticated user is a participant.
 */
export const getConversationMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const conversation = await Conversation.findById(id).populate(
      'participants',
      'fullName profilePhoto role'
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to access this conversation.',
      });
    }

    const now = new Date();
    const markResult = await Message.updateMany(
      {
        conversation: conversation._id,
        receiver: req.user._id,
        readStatus: false,
      },
      {
        $set: { readStatus: true, readAt: now },
      }
    );

    const messages = await Message.find({ conversation: conversation._id })
      .sort({ createdAt: 1 })
      .limit(200);

    if (markResult.modifiedCount > 0) {
      const io = req.app.get('io');
      const otherParticipant = conversation.participants.find(
        (p) => p._id.toString() !== req.user._id.toString()
      );
      if (io && otherParticipant) {
        io.to(`user:${otherParticipant._id.toString()}`).emit(
          'chat:messages_read',
          {
            conversationId: conversation._id.toString(),
            readBy: req.user._id.toString(),
            readAt: now.toISOString(),
          }
        );
      }
    }

    return res.status(200).json({
      success: true,
      conversationId: conversation._id,
      messages,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/chat/conversations/:id/messages
 * Persists a validated message in MongoDB and broadcasts it over Socket.IO.
 */
export const sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const trimmedContent = typeof content === 'string' ? content.trim() : '';
    if (!trimmedContent || trimmedContent.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Message must be between 1 and 2000 characters.',
      });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to send messages in this conversation.',
      });
    }

    const receiverId = conversation.participants.find(
      (p) => p.toString() !== req.user._id.toString()
    );

    if (!receiverId) {
      return res.status(400).json({
        success: false,
        message: 'Conversation recipient is missing.',
      });
    }

    const receiverUser = await User.findOne({
      _id: receiverId,
      accountStatus: 'active',
    }).select('_id');

    if (!receiverUser) {
      return res.status(403).json({
        success: false,
        message: 'Cannot send messages to an inactive or suspended account.',
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      receiver: receiverId,
      content: trimmedContent,
    });

    conversation.lastMessage = message._id;
    await conversation.save();

    const io = req.app.get('io');
    if (io) {
      const payload = {
        conversationId: conversation._id.toString(),
        message,
      };
      io.to(`conversation:${conversation._id.toString()}`).emit(
        'chat:new_message',
        payload
      );
      io.to(`user:${receiverId.toString()}`).emit('chat:new_message', payload);
    }

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/chat/conversations/:id/read
 * Marks unread incoming messages in this conversation as read.
 */
export const markConversationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to access this conversation.',
      });
    }

    const now = new Date();
    const result = await Message.updateMany(
      {
        conversation: conversation._id,
        receiver: req.user._id,
        readStatus: false,
      },
      {
        $set: { readStatus: true, readAt: now },
      }
    );

    if (result.modifiedCount > 0) {
      const io = req.app.get('io');
      const otherParticipant = conversation.participants.find(
        (p) => p.toString() !== req.user._id.toString()
      );
      if (io && otherParticipant) {
        io.to(`user:${otherParticipant.toString()}`).emit(
          'chat:messages_read',
          {
            conversationId: conversation._id.toString(),
            readBy: req.user._id.toString(),
            readAt: now.toISOString(),
          }
        );
      }
    }

    return res.status(200).json({
      success: true,
      markedCount: result.modifiedCount,
    });
  } catch (error) {
    return next(error);
  }
};
