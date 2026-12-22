import { Router, type RequestHandler, type Request, type Response } from 'express';
import { accountsController } from './accounts.controller';
import { validateRequest } from '../../middleware/validate';
import {
  loginSchema,
  refreshSchema,
  volunteerRequestOtpSchema,
  volunteerVerifyOtpSchema,
  googleAuthSchema,
  registerSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
  loginStartSchema,
  loginVerifySchema,
  loginResendSchema,
  registerStartSchema,
  registerVerifySchema,
  registerResendSchema,
  registerCompleteSchema,
  setupPasswordSchema,
} from './accounts.schema';
import { authenticate } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimiter';

const router = Router();

const asyncRoute = (handler: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req, res, next) => { void handler(req, res).catch(next); };

// ==========================================
// PASSWORDLESS LOGIN (Spec: login.md)
// ==========================================

router.post(
  ['/auth/login/start', '/auth/login/start/', '/login/start', '/login/start/'],
  authLimiter,
  validateRequest({ body: loginStartSchema }),
  asyncRoute(accountsController.loginStart)
);

router.post(
  ['/auth/login/verify', '/auth/login/verify/', '/login/verify', '/login/verify/'],
  authLimiter,
  validateRequest({ body: loginVerifySchema }),
  asyncRoute(accountsController.loginVerify)
);

router.post(
  ['/auth/login/resend', '/auth/login/resend/', '/login/resend', '/login/resend/'],
  authLimiter,
  validateRequest({ body: loginResendSchema }),
  asyncRoute(accountsController.loginResend)
);

router.post(
  ['/auth/setup-password', '/auth/setup-password/', '/auth/login/set-password'],
  authLimiter,
  validateRequest({ body: setupPasswordSchema }),
  asyncRoute(accountsController.setupPassword)
);

// ==========================================
// PASSWORDLESS REGISTER (Spec: register.md)
// ==========================================

router.post(
  ['/auth/register/start', '/auth/register/start/', '/register/start', '/register/start/'],
  authLimiter,
  validateRequest({ body: registerStartSchema }),
  asyncRoute(accountsController.registerStart)
);

router.post(
  ['/auth/register/verify', '/auth/register/verify/', '/register/verify', '/register/verify/'],
  authLimiter,
  validateRequest({ body: registerVerifySchema }),
  asyncRoute(accountsController.registerVerify)
);

router.post(
  ['/auth/register/resend', '/auth/register/resend/', '/register/resend', '/register/resend/'],
  authLimiter,
  validateRequest({ body: registerResendSchema }),
  asyncRoute(accountsController.registerResend)
);

router.post(
  ['/auth/register/complete', '/auth/register/complete/', '/register/complete', '/register/complete/'],
  authLimiter,
  validateRequest({ body: registerCompleteSchema }),
  asyncRoute(accountsController.registerComplete)
);

// Admin Authentication (POST /api/v1/auth/admin/login or /api/v1/accounts/auth/login)
router.post(
  ['/auth/admin/login', '/auth/admin/login/', '/admin/login', '/admin/login/'],
  authLimiter,
  validateRequest({ body: loginSchema }),
  asyncRoute(accountsController.login)
);


// Google Sign-In & Sign-Up (POST /api/v1/auth/google)
router.post(
  ['/auth/google', '/auth/google/', '/google', '/google/'],
  authLimiter,
  validateRequest({ body: googleAuthSchema }),
  asyncRoute(accountsController.googleAuth)
);

router.post(
  ['/login', '/login/', '/auth/login', '/auth/login/'],
  authLimiter,
  validateRequest({ body: loginSchema }),
  asyncRoute(accountsController.login)
);

// User Registration (POST /api/v1/auth/register or /api/v1/accounts/auth/register)
router.post(
  ['/register', '/register/', '/auth/register', '/auth/register/'],
  authLimiter,
  validateRequest({ body: registerSchema }),
  asyncRoute(accountsController.register)
);

// Password Recovery - Request Reset OTP (POST /api/v1/auth/forgot-password)
router.post(
  ['/forgot-password', '/forgot-password/', '/auth/forgot-password', '/auth/forgot-password/'],
  authLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  asyncRoute(accountsController.forgotPassword)
);

// Password Recovery - Verify Reset OTP (POST /api/v1/auth/verify-reset-otp)
router.post(
  ['/verify-reset-otp', '/verify-reset-otp/', '/auth/verify-reset-otp', '/auth/verify-reset-otp/'],
  authLimiter,
  validateRequest({ body: verifyResetOtpSchema }),
  asyncRoute(accountsController.verifyResetOtp)
);

// Password Recovery - Reset Password (POST /api/v1/auth/reset-password)
router.post(
  ['/reset-password', '/reset-password/', '/auth/reset-password', '/auth/reset-password/'],
  authLimiter,
  validateRequest({ body: resetPasswordSchema }),
  asyncRoute(accountsController.resetPassword)
);

// Volunteer OTP Request (POST /api/v1/auth/volunteer/request-otp)
router.post(
  [
    '/auth/volunteer/request-otp',
    '/auth/volunteer/request-otp/',
    '/volunteer/request-otp',
    '/volunteer/request-otp/',
  ],
  authLimiter,
  validateRequest({ body: volunteerRequestOtpSchema }),
  asyncRoute(accountsController.volunteerRequestOtp)
);

// Volunteer OTP Verify (POST /api/v1/auth/volunteer/verify-otp)
router.post(
  [
    '/auth/volunteer/verify-otp',
    '/auth/volunteer/verify-otp/',
    '/volunteer/verify-otp',
    '/volunteer/verify-otp/',
  ],
  authLimiter,
  validateRequest({ body: volunteerVerifyOtpSchema }),
  asyncRoute(accountsController.volunteerVerifyOtp)
);

// Session Refresh (POST /api/v1/auth/refresh)
router.post(
  ['/auth/refresh', '/auth/refresh/', '/refresh', '/refresh/'],
  validateRequest({ body: refreshSchema }),
  asyncRoute(accountsController.refresh)
);

// Logout (POST /api/v1/auth/logout)
router.post(
  ['/auth/logout', '/auth/logout/', '/logout', '/logout/'],
  authenticate,
  asyncRoute(accountsController.logout)
);

// Current User Profile (GET /api/v1/auth/me)
router.get(
  ['/me', '/me/', '/auth/me', '/auth/me/'],
  authenticate,
  asyncRoute(accountsController.me)
);

// User Portal Routes (Protected)
router.get(
  ['/portal/dashboard', '/portal/dashboard/', '/dashboard', '/dashboard/', '/auth/portal/dashboard', '/auth/portal/dashboard/'],
  authenticate,
  asyncRoute(accountsController.getPortalDashboard)
);

router.post(
  ['/portal/events/:id/join', '/portal/events/:id/join/', '/events/:id/join', '/events/:id/join/', '/auth/portal/events/:id/join'],
  authenticate,
  asyncRoute(accountsController.joinPortalEvent)
);

router.put(
  ['/portal/profile', '/portal/profile/', '/profile', '/profile/', '/auth/portal/profile'],
  authenticate,
  asyncRoute(accountsController.updatePortalProfile)
);

export default router;
