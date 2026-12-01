import { Router } from 'express';
import {
  signup,
  login,
  refresh,
  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  logout,
} from '../controllers/authController.js';
import {
  signupLimiter,
  resendVerificationLimiter,
  verifyEmailLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from '../middleware/rateLimiters.js';
import {
  signupSchema,
  loginSchema,
  resendVerificationSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/authValidator.js';
import { validate } from '../validators/validateMiddleware.js';

const router = Router();
router.route('/signup').post(signupLimiter, validate(signupSchema), signup);
router.route('/login').post(validate(loginSchema), login);
router.post(
  '/verify-email',
  verifyEmailLimiter,
  validate(verifyEmailSchema),
  verifyEmail,
);
router.post(
  '/resend-verification',
  resendVerificationLimiter,
  validate(resendVerificationSchema),
  resendVerificationEmail,
);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  forgotPassword,
);
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  resetPassword,
);
router.route('/refresh').post(refresh);
router.route('/logout').post(logout);

export default router;
