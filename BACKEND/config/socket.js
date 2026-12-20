import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { Conversation, User } from '../models/index.js';
import { AUTH_COOKIE_NAME } from '../utils/jwt.js';

const parseCookieHeader = (cookieHeader = '') => {
  const cookies = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(value);
    }
  });
  return cookies;
};

/**
 * Initializes Socket.IO with JWT cookie authentication and per-conversation
 * participant authorization for real-time MateFlat messaging.
 *
 * @param {import('http').Server} httpServer
 * @returns {import('socket.io').Server}
 */
const initializeSocket = (httpServer) => {
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authenticate every socket connection via HTTP-only JWT cookie (or handshake auth token)
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
      const token =
        cookies[AUTH_COOKIE_NAME] || socket.handshake.auth?.token || null;

      if (!token || !process.env.JWT_SECRET) {
        return next(new Error('Authentication required for real-time chat.'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select(
        '_id fullName role accountStatus'
      );

      if (!user || user.accountStatus !== 'active') {
        return next(new Error('Account is inactive or no longer valid.'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication session.'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    socket.on('chat:join_conversation', async (conversationId, ack) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) {
          ack?.({ ok: false, message: 'Invalid conversation ID.' });
          return;
        }

        const conversation = await Conversation.findById(conversationId).select(
          'participants'
        );
        const allowed =
          conversation &&
          conversation.participants.some((p) => p.toString() === userId);

        if (!allowed) {
          ack?.({ ok: false, message: 'Unauthorized conversation access.' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, message: 'Unable to join conversation.' });
      }
    });

    socket.on('chat:leave_conversation', (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });
  });

  return io;
};

export default initializeSocket;
