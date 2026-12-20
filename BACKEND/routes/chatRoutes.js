import { Router } from 'express';
import {
  getConversationMessages,
  getConversations,
  markConversationRead,
  sendMessage,
  startOrGetConversation,
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const messageRateLimiter = createRateLimiter({
  windowMs: 30 * 1000,
  maxRequests: 25,
  message: 'You are sending messages too quickly. Please wait a few seconds.',
});

router.use(protect);

router.get('/conversations', getConversations);
router.post('/conversations', startOrGetConversation);
router.get('/conversations/:id/messages', getConversationMessages);
router.post('/conversations/:id/messages', messageRateLimiter, sendMessage);
router.patch('/conversations/:id/read', markConversationRead);

export default router;
