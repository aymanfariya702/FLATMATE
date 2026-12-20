import { Router } from 'express';
import {
  cancelContactRequest,
  getMyContactRequests,
  getReceivedContactRequests,
  respondToContactRequest,
  sendContactRequest,
} from '../controllers/contactRequestController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const requestLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Too many connection requests. Please wait a minute before trying again.',
});

router.use(protect);

router.get('/', getMyContactRequests);
router.get('/received', getReceivedContactRequests);
router.post('/', requestLimiter, sendContactRequest);
router.patch('/:id/respond', respondToContactRequest);
router.delete('/:id', cancelContactRequest);

export default router;
