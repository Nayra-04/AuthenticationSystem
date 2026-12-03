import { Router } from 'express';
import {
  getMe,
  getAllUsers,
  changePassword,
  updateMe,
} from '../controllers/userController.js';
import {
  changePasswordSchema,
  updateMeSchema,
} from '../validators/authValidator.js';
import { isAuthenticated, restrictTo } from '../middleware/authMiddleware.js';
import { validate } from '../validators/validateMiddleware.js';

const router = Router();

router.use(isAuthenticated);

router.get('/me', getMe);
router.route('/').get(restrictTo('admin'), getAllUsers);
router.patch(
  '/change-password',
  validate(changePasswordSchema),
  changePassword,
);
router.patch('/update-me', validate(updateMeSchema), updateMe);
export default router;
