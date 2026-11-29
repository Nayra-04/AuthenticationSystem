import { Router } from 'express';
import {
  signup,
  login,
  refresh,
  logout,
} from '../controllers/authController.js';
import { signupSchema, loginSchema } from '../validators/authValidator.js';
import { validate } from '../validators/validateMiddleware.js';

const router = Router();
router.route('/signup').post(validate(signupSchema), signup);
router.route('/login').post(validate(loginSchema), login);
router.route('/refresh').post(refresh);
router.route('/logout').post(logout);

export default router;
