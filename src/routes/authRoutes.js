import { Router } from 'express';
import {
  signup,
  login,
  refresh,
  verifyEmail,
  resendVerificationEmail,
  logout,
} from '../controllers/authController.js';
import {
  signupLimiter,
  resendVerificationLimiter,
} from '../middleware/rateLimiters.js';
import {
  signupSchema,
  loginSchema,
  resendVerificationSchema,
  verifyEmailSchema,
} from '../validators/authValidator.js';
import { validate } from '../validators/validateMiddleware.js';

const router = Router();
router.route('/signup').post(signupLimiter, validate(signupSchema), signup);
router.route('/login').post(validate(loginSchema), login);
router.post('/verify-email', validate(verifyEmailSchema), verifyEmail);
router.post(
  '/resend-verification',
  resendVerificationLimiter,
  // validate(resendVerificationSchema),
  resendVerificationEmail,
);
router.route('/refresh').post(refresh);
router.route('/logout').post(logout);

export default router;
