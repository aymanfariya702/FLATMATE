import { Router } from 'express';
import {
  getProperties,
  getPropertyById,
  getSavedProperties,
  removePropertyFromWishlist,
  savePropertyToWishlist,
} from '../controllers/propertyController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getProperties);
router.get('/saved', protect, getSavedProperties);
router.get('/:id', getPropertyById);
router.post('/:id/save', protect, savePropertyToWishlist);
router.delete('/:id/save', protect, removePropertyFromWishlist);

export default router;
