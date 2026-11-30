import { Router } from 'express';
import { getMe, getAllUsers } from '../controllers/userController.js';
import { isAuthenticated, restrictTo } from '../middleware/authMiddleware.js';

const router = Router();

router.route('/me').get(isAuthenticated, getMe);
router.route('/').get(isAuthenticated, restrictTo('admin'), getAllUsers);

export default router;
