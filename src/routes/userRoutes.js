import { Router } from 'express';
import { getMe } from '../controllers/userController.js';
import { isAuthenticated } from '../middleware/authMiddleware.js';

const router = Router();

router.route('/me').get(isAuthenticated, getMe);

export default router;
