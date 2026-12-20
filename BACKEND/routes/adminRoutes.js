import { Router } from 'express';
import {
  getAdminOverview,
  getAdminProperties,
  getAdminReports,
  getAdminUserDetails,
  getAdminUsers,
  removePropertyByAdmin,
  updatePropertyStatusByAdmin,
  updateReportByAdmin,
  updateUserAccountStatus,
} from '../controllers/adminController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

// Strictly enforce authenticated admin access on all routes
router.use(protect, authorizeRoles('admin'));

router.get('/overview', getAdminOverview);

router.get('/users', getAdminUsers);
router.get('/users/:id', getAdminUserDetails);
router.patch('/users/:id/status', updateUserAccountStatus);

router.get('/properties', getAdminProperties);
router.patch('/properties/:id/status', updatePropertyStatusByAdmin);
router.delete('/properties/:id', removePropertyByAdmin);

router.get('/reports', getAdminReports);
router.patch('/reports/:id', updateReportByAdmin);

export default router;
