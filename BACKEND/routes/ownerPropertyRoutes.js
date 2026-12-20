import { Router } from 'express';
import {
  createOwnerProperty,
  deleteOwnerProperty,
  getOwnerProperties,
  updateOwnerProperty,
} from '../controllers/ownerPropertyController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import {
  handleUpload,
  uploadPropertyImages,
} from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('owner'));

router.get('/', getOwnerProperties);
router.post('/', handleUpload(uploadPropertyImages), createOwnerProperty);
router.put('/:id', handleUpload(uploadPropertyImages), updateOwnerProperty);
router.delete('/:id', deleteOwnerProperty);

export default router;
