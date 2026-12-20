import { Router } from 'express';
import {
  getFlatmateById,
  getFlatmates,
  getSavedFlatmates,
  saveFlatmateProfile,
  unsaveFlatmateProfile,
} from '../controllers/flatmateController.js';
import { optionalProtect, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalProtect, getFlatmates);
router.get('/saved', protect, getSavedFlatmates);
router.get('/:profileId', optionalProtect, getFlatmateById);
router.post('/:profileId/save', protect, saveFlatmateProfile);
router.delete('/:profileId/save', protect, unsaveFlatmateProfile);

export default router;
