import { Router } from 'express';
import {
  getMyProfile,
  getPublicProfile,
  upsertMyProfile,
} from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  handleUpload,
  uploadProfilePicture,
} from '../middleware/uploadMiddleware.js';

const router = Router();

router.get('/me', protect, getMyProfile);
router.put('/me', protect, handleUpload(uploadProfilePicture), upsertMyProfile);
router.get('/:userId', getPublicProfile);

export default router;
