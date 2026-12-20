import { Router } from 'express';
import { createReport } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const reportLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 10,
  message: 'Too many reports submitted in a short period. Please try again later.',
});

router.post('/', protect, reportLimiter, createReport);

export default router;
