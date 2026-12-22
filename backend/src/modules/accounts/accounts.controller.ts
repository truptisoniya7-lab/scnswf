import { issueTokens, validateSession, revokeSession } from '../../services/session.service';
import { Request, Response } from 'express';
import { usersRepo, auditRepo, applicationsRepo, dbStore } from '../../db';
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  verifyRefreshToken,
} from '../../utils/security';
import { sendSuccess, sendError } from '../../utils/response';
import { otpService } from './otp.service';

const ADMIN_ROLES = ['super_admin', 'admin', 'content_editor', 'applications_reviewer'];

export const accountsController = {
  // Authentication (email + password)
  login: async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const user = usersRepo.findByEmail(email);

    if (!user || !user.isActive) {
      sendError(res, 401, 'invalid_credentials', 'No active account found with the given credentials.');
      return;
    }

    // Backend-authoritative verification: ensure admin privileges only if requesting admin routes
    const isAdminPath = req.path.includes('/admin');
    if (isAdminPath && !user.isStaff && !ADMIN_ROLES.includes(user.role)) {
      sendError(res, 403, 'permission_denied', 'This account is not authorized for administrative access.');
      return;
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      sendError(res, 401, 'invalid_credentials', 'No active account found with the given credentials.');
      return;
    }

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: `${user.firstName} ${user.lastName}`.trim(),
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: user.id,
      actor_email: user.email,
      action: isAdminPath ? 'admin_login' : 'user_login',
      entity_type: 'User',
      entity_id: user.id,
      details: { ip: req.ip },
    });

    const computedSystemRole = user.systemRole || (user.role === 'super_admin' ? 'superadmin' : user.role === 'admin' || user.isStaff ? 'staff' : 'user');
    sendSuccess(res, {
      accessToken: access,
      access,
      refresh,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
        name: `${user.firstName} ${user.lastName}`.trim(),
        role: user.role,
        systemRole: computedSystemRole,
        is_staff: user.isStaff,
        phone: user.phone || '',
        status: user.status || (user.isActive ? 'active' : 'suspended'),
        createdAt: user.createdAt || new Date().toISOString(),
      },
    });
  },

  // Volunteer OTP Request
  volunteerRequestOtp: async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;
    const result = await otpService.requestOtp(email);

    if (!result.success) {
      if (result.errorType === 'not_found') {
        sendError(res, 404, 'volunteer_not_found', result.message);
        return;
      }
      if (result.errorType === 'not_approved') {
        sendError(res, 403, 'volunteer_not_approved', result.message);
        return;
      }
      if (result.errorType === 'cooldown') {
        sendError(res, 429, 'cooldown_active', result.message, {
          cooldown_seconds: result.cooldownSeconds,
        });
        return;
      }
      sendError(res, 500, 'otp_dispatch_failed', result.message);
      return;
    }

    sendSuccess(res, {
      message: result.message,
      resend_cooldown: result.cooldownSeconds || 60,
    });
  },

  // Volunteer OTP Verification
  volunteerVerifyOtp: async (req: Request, res: Response): Promise<void> => {
    const { email, otp } = req.body;
    const result = otpService.verifyOtp(email, otp);

    if (!result.success || !result.volunteer) {
      const statusCode = result.errorType === 'not_found' ? 404 : 400;
      sendError(res, statusCode, result.errorType || 'verification_failed', result.message);
      return;
    }

    const payload = {
      userId: result.volunteer.id,
      email: result.volunteer.email,
      role: 'volunteer' as const,
      name: result.volunteer.name,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: result.volunteer.id,
      actor_email: result.volunteer.email,
      action: 'volunteer_otp_login',
      entity_type: 'VolunteerApplication',
      entity_id: result.volunteer.id,
      details: { ip: req.ip },
    });

    sendSuccess(res, {
      access,
      refresh,
      user: {
        id: result.volunteer.id,
        email: result.volunteer.email,
        name: result.volunteer.name,
        role: 'volunteer',
      },
    });
  },

  refresh: async (req: Request, res: Response): Promise<void> => {
    const { refresh } = req.body;
    try {
      const payload = await validateSession(verifyRefreshToken(refresh));

      const { sid, userId, email, role, systemRole, name } = payload;
      const access = generateAccessToken({ sid, userId, email, role, systemRole, name });
      sendSuccess(res, { access, accessToken: access });
    } catch (err) {
      sendError(res, 401, 'token_invalid', 'Token is invalid or expired.');
    }
  },

  logout: async (req: Request, res: Response): Promise<void> => {
    if (req.user?.sid) await revokeSession(req.user.sid);
    sendSuccess(res, { message: 'Successfully logged out.' });
  },

  me: async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      sendError(res, 401, 'authentication_required', 'Authentication credentials were not provided.');
      return;
    }

    if (req.user.role === 'volunteer') {
      const volunteer = otpService.findApprovedVolunteer(req.user.email);
      if (!volunteer) {
        sendError(res, 404, 'not_found', 'Volunteer record not found.');
        return;
      }

      sendSuccess(res, {
        id: volunteer.id,
        email: volunteer.email,
        name: volunteer.name,
        role: 'volunteer',
        status: volunteer.status,
        phone: (volunteer as any).phone || null,
        location: (volunteer as any).location || null,
        skills: (volunteer as any).skills || null,
      });
      return;
    }

    const user = usersRepo.findById(req.user.userId);
    if (!user) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    const profile = usersRepo.findProfileByUserId(user.id);
    const computedSystemRole = user.systemRole || (user.role === 'super_admin' ? 'superadmin' : user.role === 'admin' || user.isStaff ? 'staff' : 'user');

    sendSuccess(res, {
      id: user.id,
      email: user.email,
      first_name: user.firstName,
      last_name: user.lastName,
      name: `${user.firstName} ${user.lastName}`.trim(),
      role: user.role,
      systemRole: computedSystemRole,
      registrationRole: user.registrationRole || (['internship', 'donor', 'volunteer'].includes(user.role) ? user.role : 'volunteer'),
      status: user.status || (user.isActive ? 'active' : 'suspended'),
      is_staff: user.isStaff,
      phone: profile?.phone || user.phone || null,
      avatar_url: profile?.avatarUrl || null,
      created_at: user.createdAt,
    });
  },

  // Google Authentication (Sign In & Sign Up)
  googleAuth: async (req: Request, res: Response): Promise<void> => {
    const { email, name, avatar } = req.body;
    let user = usersRepo.findByEmail(email);

    if (!user) {
      const parts = (name || 'Supporter').trim().split(' ');
      const firstName = parts[0] || 'SCNSWF';
      const lastName = parts.slice(1).join(' ') || 'Member';

      user = usersRepo.create({
        email: email.toLowerCase().trim(),
        passwordHash: '',
        salt: '',
        firstName,
        lastName,
        isStaff: false,
        isActive: true,
        role: 'volunteer',
      });
    }

    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || 'Supporter';
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: fullName,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'google_auth_login',
      entity_type: 'User',
      entity_id: user.id,
      details: { ip: req.ip, avatar },
    });

    sendSuccess(res, {
      access,
      refresh,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
        name: fullName,
        role: user.role,
        is_staff: user.isStaff,
        avatar_url: avatar || null,
      },
    });
  },

  // User Registration
  register: async (req: Request, res: Response): Promise<void> => {
    const { email, password, name, role } = req.body;
    const normalized = email.toLowerCase().trim();
    const existing = usersRepo.findByEmail(normalized);

    if (existing) {
      sendError(res, 409, 'user_already_exists', 'An account with this email address already exists. Please log in.');
      return;
    }

    const { hash, salt } = hashPassword(password);
    const parts = (name || 'Member').trim().split(/\s+/);
    const firstName = parts[0] || 'Member';
    const lastName = parts.slice(1).join(' ') || '';

    const newUser = usersRepo.create({
      email: normalized,
      passwordHash: hash,
      salt,
      firstName,
      lastName,
      isStaff: false,
      isActive: true,
      role: (role as any) || 'volunteer',
    });

    const fullName = `${newUser.firstName} ${newUser.lastName}`.trim();
    const payload = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: fullName,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: newUser.id,
      actor_email: newUser.email,
      action: 'user_register',
      entity_type: 'User',
      entity_id: newUser.id,
      details: { ip: req.ip },
    });

    sendSuccess(
      res,
      {
        access,
        refresh,
        user: {
          id: newUser.id,
          email: newUser.email,
          first_name: newUser.firstName,
          last_name: newUser.lastName,
          name: fullName,
          role: newUser.role,
          is_staff: newUser.isStaff,
        },
      },
      201
    );
  },

  // Password Recovery: Request Reset OTP
  forgotPassword: async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;
    const result = await otpService.requestPasswordResetOtp(email);

    if (!result.success) {
      if (result.errorType === 'cooldown') {
        sendError(res, 429, 'cooldown_active', result.message, {
          cooldown_seconds: result.cooldownSeconds,
        });
        return;
      }
      sendError(res, 500, 'otp_dispatch_failed', result.message);
      return;
    }

    sendSuccess(res, {
      message: result.message,
      resend_cooldown: result.cooldownSeconds || 60,
    });
  },

  // Password Recovery: Verify OTP Code
  verifyResetOtp: async (req: Request, res: Response): Promise<void> => {
    const { email, otp } = req.body;
    const result = otpService.verifyPasswordResetOtp(email, otp);

    if (!result.success) {
      sendError(res, 400, result.errorType || 'invalid_otp', result.message);
      return;
    }

    sendSuccess(res, {
      message: result.message,
      email,
      verified: true,
    });
  },

  // Password Recovery: Reset Password
  resetPassword: async (req: Request, res: Response): Promise<void> => {
    const { email, otp, newPassword } = req.body;
    const normalized = email.toLowerCase().trim();

    const consumed = otpService.consumePasswordResetOtp(normalized, otp);
    if (!consumed) {
      sendError(res, 400, 'invalid_otp', 'Verification code is invalid or has expired.');
      return;
    }

    const user = usersRepo.findByEmail(normalized);
    if (!user) {
      sendError(res, 404, 'not_found', 'No user account found for this email address.');
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    usersRepo.updatePassword(user.id, hash, salt);
    await dbStore.flushAuthWrites('users', user.id);

    auditRepo.log({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'password_reset',
      entity_type: 'User',
      entity_id: user.id,
      details: { ip: req.ip },
    });

    sendSuccess(res, {
      message: 'Your password has been reset successfully. Please log in with your new password.',
    });
  },

  // ==========================================
  // PASSWORDLESS LOGIN (Spec: login.md)
  // ==========================================

  loginStart: async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      sendError(res, 400, 'INVALID_INPUT', 'A valid email address is required.');
      return;
    }

    let result: any;
    try {
      result = await otpService.startPasswordlessLogin(email);
    } catch (err: any) {
      console.error('[loginStart] OTP send failed:', err.message);
      sendError(res, 500, 'OTP_SEND_FAILED', err.message || 'Failed to send verification code. Please try again.');
      return;
    }

    auditRepo.log({
      actor_user_id: 'anonymous',
      actor_email: email,
      action: 'login_start_otp_requested',
      entity_type: 'Auth',
      entity_id: result.loginId,
      details: { ip: req.ip, loginId: result.loginId },
    });

    sendSuccess(res, result);
  },

  loginVerify: async (req: Request, res: Response): Promise<void> => {
    const { loginId, otp } = req.body;
    if (!loginId || !otp) {
      sendError(res, 400, 'INVALID_INPUT', 'loginId and otp are required.');
      return;
    }

    const result = otpService.verifyPasswordlessLogin(loginId, otp);

    if (!result.success) {
      sendError(res, 400, result.errorType || 'OTP_INVALID', result.message);
      return;
    }

    const user = result.user;

    // New user: OTP verified but no account yet — tell frontend to show set-password screen
    if (user?.isNewUser) {
      sendSuccess(res, {
        isNewUser: true,
        email: user.email,
        message: result.message,
      });
      return;
    }

    if (!user) {
      sendError(res, 400, 'OTP_INVALID', 'Verification failed. Please try again.');
      return;
    }

    const fullName = user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Supporter';
    const computedSystemRole = user.systemRole || (user.role === 'super_admin' ? 'superadmin' : user.role === 'admin' || user.isStaff ? 'staff' : 'user');
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      systemRole: computedSystemRole,
      name: fullName,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'passwordless_login_verified',
      entity_type: 'User',
      entity_id: user.id,
      details: { ip: req.ip },
    });

    sendSuccess(res, {
      accessToken: access,
      access,
      refresh,
      user: {
        id: user.id,
        name: fullName,
        phone: user.phone || '',
        email: user.email,
        emailVerified: true,
        role: user.role,
        systemRole: computedSystemRole,
        registrationRole: user.registrationRole || (['internship', 'donor', 'volunteer'].includes(user.role) ? user.role : 'volunteer'),
        status: user.status || (user.isActive ? 'active' : 'suspended'),
        createdAt: user.createdAt || new Date().toISOString(),
      },
    });
  },

  loginResend: async (req: Request, res: Response): Promise<void> => {
    const { loginId } = req.body;
    const result = await otpService.resendPasswordlessLogin(loginId);

    if (!result.success) {
      const status = result.errorType === 'RATE_LIMITED' ? 429 : 400;
      sendError(res, status, result.errorType || 'RATE_LIMITED', result.message);
      return;
    }

    sendSuccess(res, {
      otpExpiresInSec: result.otpExpiresInSec,
      resendAfterSec: result.resendAfterSec,
    });
  },

  setupPassword: async (req: Request, res: Response): Promise<void> => {
    const { email, password, name, phone, role } = req.body;
    const normalized = email.toLowerCase().trim();
    let user = usersRepo.findByEmail(normalized);

    let passwordHash = '';
    let passwordSalt = '';
    if (password && password.length >= 6) {
      const hashed = hashPassword(password);
      passwordHash = hashed.hash;
      passwordSalt = hashed.salt;
    }

    if (!user) {
      const parts = (name || 'Supporter').trim().split(/\s+/);
      const firstName = parts[0] || 'Supporter';
      const lastName = parts.slice(1).join(' ') || '';

      user = usersRepo.create({
        email: normalized,
        passwordHash,
        salt: passwordSalt,
        firstName,
        lastName,
        phone: phone || '',
        isStaff: false,
        isActive: true,
        role: (role as any) || 'volunteer',
      });
    } else {
      if (passwordHash) {
        usersRepo.updatePassword(user.id, passwordHash, passwordSalt);
      }
      const updates: Record<string, any> = {};
      if (name) {
        const parts = name.trim().split(/\s+/);
        updates.firstName = parts[0] || user.firstName;
        updates.lastName = parts.slice(1).join(' ') || user.lastName;
      }
      if (phone) {
        updates.phone = phone;
      }
      if (role) {
        updates.role = role as any;
      }
      if (Object.keys(updates).length > 0) {
        user = usersRepo.update(user.id, updates) || user;
      }
    }

    const fullName = user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Supporter';
    const computedSystemRole = user.systemRole || (user.role === 'super_admin' ? 'superadmin' : user.role === 'admin' || user.isStaff ? 'staff' : 'user');
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      systemRole: computedSystemRole,
      name: fullName,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'user_setup_password_completed',
      entity_type: 'User',
      entity_id: user.id,
      details: { ip: req.ip },
    });

    sendSuccess(res, {
      accessToken: access,
      access,
      refresh,
      user: {
        id: user.id,
        name: fullName,
        phone: user.phone || '',
        email: user.email,
        emailVerified: true,
        role: user.role,
        systemRole: computedSystemRole,
        registrationRole: user.registrationRole || (['internship', 'donor', 'volunteer'].includes(user.role) ? user.role : 'volunteer'),
        status: user.status || (user.isActive ? 'active' : 'suspended'),
        createdAt: user.createdAt || new Date().toISOString(),
      },
    });
  },

  // ==========================================
  // PASSWORDLESS REGISTER (Spec: register.md)
  // ==========================================

  registerStart: async (req: Request, res: Response): Promise<void> => {
    const { name, phone, email, password } = req.body;
    const result = await otpService.startPasswordlessRegister(name, phone, email, password);

    if (!result.success) {
      if (result.errorType === 'EMAIL_EXISTS') {
        sendError(res, 409, 'EMAIL_EXISTS', result.message || 'This email is already registered. Log in instead.');
        return;
      }
      sendError(res, 400, result.errorType || 'INVALID_INPUT', result.message || 'Invalid registration details.');
      return;
    }

    auditRepo.log({
      actor_user_id: 'anonymous',
      actor_email: email,
      action: 'register_start_otp_requested',
      entity_type: 'Registration',
      entity_id: result.registrationId || 'anonymous',
      details: { ip: req.ip, registrationId: result.registrationId },
    });

    sendSuccess(res, {
      registrationId: result.registrationId,
      otpExpiresInSec: result.otpExpiresInSec,
      resendAfterSec: result.resendAfterSec,
    });
  },

  registerVerify: async (req: Request, res: Response): Promise<void> => {
    const { registrationId, otp } = req.body;
    const result = otpService.verifyPasswordlessRegister(registrationId, otp);

    if (!result.success) {
      sendError(res, 400, result.errorType || 'OTP_INVALID', result.message);
      return;
    }

    sendSuccess(res, { verified: true });
  },

  registerResend: async (req: Request, res: Response): Promise<void> => {
    const { registrationId } = req.body;
    const result = await otpService.resendPasswordlessRegister(registrationId);

    if (!result.success) {
      const status = result.errorType === 'RATE_LIMITED' ? 429 : 400;
      sendError(res, status, result.errorType || 'RATE_LIMITED', result.message);
      return;
    }

    sendSuccess(res, {
      otpExpiresInSec: result.otpExpiresInSec,
      resendAfterSec: result.resendAfterSec,
    });
  },

  registerComplete: async (req: Request, res: Response): Promise<void> => {
    const { registrationId, role } = req.body;
    const result = otpService.completePasswordlessRegister(registrationId, role);

    if (!result.success || !result.user) {
      const status = result.errorType === 'EMAIL_EXISTS' ? 409 : 400;
      sendError(res, status, result.errorType || 'INVALID_INPUT', result.message);
      return;
    }

    const newUser = result.user;
    const payload = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name,
    };
    const { access, refresh } = await issueTokens(payload);

    auditRepo.log({
      actor_user_id: newUser.id,
      actor_email: newUser.email,
      action: 'user_register_completed',
      entity_type: 'User',
      entity_id: newUser.id,
      details: { ip: req.ip, role },
    });

    sendSuccess(
      res,
      {
        accessToken: access,
        access,
        refresh,
        user: newUser,
      },
      201
    );
  },

  // ==========================================
  // VOLUNTEER / USER PORTAL
  // ==========================================
  getPortalDashboard: async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      sendError(res, 401, 'authentication_required', 'Authentication required.');
      return;
    }

    const userId = req.user.userId;
    let user: any = usersRepo.findById(userId) || (req.user.email ? usersRepo.findByEmail(req.user.email) : null);
    if (!user && req.user.email) {
      const vol = otpService.findApprovedVolunteer(req.user.email);
      if (vol) {
        user = {
          id: vol.id,
          name: vol.name,
          firstName: vol.name.split(' ')[0] || 'Volunteer',
          lastName: vol.name.split(' ').slice(1).join(' ') || '',
          email: vol.email,
          role: 'volunteer',
          isActive: true,
          status: 'active',
          phone: (vol as any).phone || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
    }
    if (!user) {
      user = {
        id: userId,
        name: req.user.name || 'Member',
        firstName: (req.user.name || 'Member').split(' ')[0],
        lastName: (req.user.name || '').split(' ').slice(1).join(' '),
        email: req.user.email,
        role: req.user.role || 'volunteer',
        isActive: true,
        status: 'active',
        phone: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const state = dbStore.getState();
    state.userPortalData = state.userPortalData || {};
    if (!state.userPortalData[user.id]) {
      state.userPortalData[user.id] = {
        eventsJoined: 0,
        volunteerHours: 0,
        campsSupported: 0,
        certificatesEarned: 0,
        joinedEventIds: [],
        activities: [],
      };
      dbStore.update(() => { });
      dbStore.syncDocument('userPortalData', user.id, state.userPortalData[user.id]);
    }

    const portalData = state.userPortalData[user.id];
    // Remove IDs from legacy unconfirmed demo fixtures while preserving real confirmed registrations.
    const demoEventIds = new Set(['e3333333-3333-3333-3333-333333333333', 'e1111111-1111-1111-1111-111111111111']);
    const confirmedRegistrationIds = new Set<string>(
      (portalData.eventRegistrations || [])
        .filter((r: any) => r.status === 'confirmed')
        .map((r: any) => r.eventId)
    );
    const joinedEventIds = [
      ...new Set([
        ...(portalData.joinedEventIds || []).filter(
          (id: string) => !demoEventIds.has(id) || confirmedRegistrationIds.has(id)
        ),
        ...confirmedRegistrationIds,
      ]),
    ];
    const registrationCount = joinedEventIds.length;
    const volunteerHours = Number(portalData.verifiedVolunteerHours || 0);
    const campsSupported = Number(portalData.attendedCampCount || 0);
    const certificatesEarned = Array.isArray(portalData.certificateIds) ? portalData.certificateIds.length : 0;
    const emailKey = String(user.email || req.user.email || '').toLowerCase().trim();
    const matchingApplications = [
      ...(state.volunteerApplications || []).filter((a: any) => a.email?.toLowerCase().trim() === emailKey).map((a: any) => ({ ...a, applicationType: 'Volunteer' })),
      ...(state.internshipApplications || []).filter((a: any) => a.email?.toLowerCase().trim() === emailKey).map((a: any) => ({ ...a, applicationType: 'Internship' })),
    ].sort((a: any, b: any) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime());
    const applications = matchingApplications.map((item: any) => ({
      type: item.applicationType,
      status: item.status === 'accepted' ? 'approved' : item.status === 'new' ? 'pending' : item.status === 'in_review' ? 'under_review' : item.status,
      startDate: item.start_date || (item.status === 'accepted' ? [...(item.status_history || [])].reverse().find((entry: any) => entry.status === 'approved')?.at?.slice(0, 10) : null),
      updatedAt: item.updated_at || item.created_at,
    }));
    const appActivities = matchingApplications.map((item: any) => {
      const status = item.status === 'accepted' ? 'approved' : item.status === 'new' ? 'pending' : item.status === 'in_review' ? 'under_review' : item.status;
      return {
        id: `application-${item.id}-${status}`,
        text: `${item.applicationType} application ${status === 'approved' ? 'approved' : status === 'rejected' ? 'declined' : status === 'under_review' ? 'under review' : 'received'}`,
        timestamp: status === 'approved' && item.start_date ? `Starts ${item.start_date}` : new Date(item.updated_at || item.created_at).toLocaleDateString('en-IN'),
      };
    });
    const application = matchingApplications[0];
    const appStatus = applications[0]?.status || null;
    const appStartDate = applications[0]?.startDate || null;
    const realActivities = (portalData.activities || []).filter((a: any) => !['act-1', 'act-2', 'act-3', 'act-4'].includes(a.id));
    const recentActivities = [...appActivities, ...realActivities].slice(0, 20);
    const upcomingEvents = (state.events || []).filter((e: any) => e.status === 'published');
    const computedSystemRole =
      user.systemRole || (user.role === 'super_admin' ? 'superadmin' : user.role === 'admin' || user.isStaff ? 'staff' : 'user');

    sendSuccess(res, {
      user: {
        id: user.id,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || 'Member',
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || '',
        role: user.role || 'volunteer',
        systemRole: computedSystemRole,
        status: user.status || (user.isActive ? 'active' : 'suspended'),
        createdAt: user.createdAt,
        applicationType: application?.applicationType || null,
        applicationStatus: appStatus || null,
        applicationStartDate: appStartDate,
        applications,
      },
      stats: {
        eventsJoined: registrationCount,
        volunteerHours,
        campsSupported,
        certificatesEarned,
      },
      joinedEventIds,
      pendingEventIds: (portalData.eventRegistrations || []).filter((r: any) => r.status === 'pending').map((r: any) => r.eventId),
      upcomingEvents,
      recentActivities,
    });
  },

  joinPortalEvent: async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      sendError(res, 401, 'authentication_required', 'Authentication required.');
      return;
    }

    const { id } = req.params;
    const resolvedUser =
      usersRepo.findById(req.user.userId) ||
      (req.user.email ? usersRepo.findByEmail(req.user.email) : null);
    const userId = resolvedUser?.id || req.user.userId;
    const state = dbStore.getState();
    const event = (state.events || []).find((e: any) => e.id === id || e.slug === id);

    if (!event) {
      sendError(res, 404, 'event_not_found', 'Event not found.');
      return;
    }

    state.userPortalData = state.userPortalData || {};
    if (!state.userPortalData[userId]) {
      state.userPortalData[userId] = {
        eventsJoined: 0,
        volunteerHours: 0,
        campsSupported: 0,
        certificatesEarned: 0,
        joinedEventIds: [],
        activities: [],
      };
    }

    const data = state.userPortalData[userId];
    data.joinedEventIds = data.joinedEventIds || [];
    data.eventRegistrations = data.eventRegistrations || [];
    const existingRegistration = data.eventRegistrations.find((r: any) => r.eventId === event.id);
    if (!existingRegistration) {
      const registrationStatus = event.requires_approval ? 'pending' : 'confirmed';
      data.eventRegistrations.push({ eventId: event.id, status: registrationStatus, registeredAt: new Date().toISOString() });
      if (registrationStatus === 'confirmed' && !data.joinedEventIds.includes(event.id)) data.joinedEventIds.push(event.id);
      data.activities = [
        {
          id: `act-${Date.now()}`,
          text: registrationStatus === 'confirmed' ? `Registration confirmed: ${event.title}` : `Registration requested: ${event.title}`,
          timestamp: new Date().toLocaleDateString('en-IN'),
        },
        ...(data.activities || []),
      ];
      dbStore.update(() => { });
      dbStore.syncDocument('userPortalData', userId, data);
    }

    auditRepo.log({
      actor_user_id: userId,
      actor_email: req.user.email,
      action: 'volunteer_joined_event',
      entity_type: 'Event',
      entity_id: event.id,
      details: { eventTitle: event.title },
    });

    const demoEventIds = new Set(['e3333333-3333-3333-3333-333333333333', 'e1111111-1111-1111-1111-111111111111']);
    const confirmedRegistrationIds = new Set<string>(
      (data.eventRegistrations || [])
        .filter((r: any) => r.status === 'confirmed')
        .map((r: any) => r.eventId)
    );
    const joinedEventIds = [
      ...new Set([
        ...(data.joinedEventIds || []).filter(
          (eventId: string) => !demoEventIds.has(eventId) || confirmedRegistrationIds.has(eventId)
        ),
        ...confirmedRegistrationIds,
      ]),
    ];

    sendSuccess(res, {
      message: existingRegistration?.status === 'confirmed'
        ? `You are already registered for ${event.title}.`
        : existingRegistration?.status === 'pending'
          ? `Your registration for ${event.title} is awaiting staff approval.`
          : event.requires_approval
            ? `Your registration for ${event.title} is awaiting staff approval.`
            : `Successfully registered for ${event.title}!`,
      stats: {
        eventsJoined: joinedEventIds.length,
        volunteerHours: Number(data.verifiedVolunteerHours || 0),
        campsSupported: Number(data.attendedCampCount || 0),
        certificatesEarned: Array.isArray(data.certificateIds) ? data.certificateIds.length : 0,
      },
      joinedEventIds,
      pendingEventIds: data.eventRegistrations.filter((r: any) => r.status === 'pending').map((r: any) => r.eventId),
      recentActivities: data.activities,
    });
  },

  updatePortalProfile: async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      sendError(res, 401, 'authentication_required', 'Authentication required.');
      return;
    }

    const userId = req.user.userId;
    const { name, phone } = req.body;
    const user = usersRepo.findById(userId) || (req.user.email ? usersRepo.findByEmail(req.user.email) : null);

    if (!user) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    if (typeof name === 'string' && name.trim()) {
      const parts = name.trim().split(/\s+/);
      user.firstName = parts[0] || user.firstName;
      user.lastName = parts.slice(1).join(' ');
    }
    if (typeof phone === 'string') {
      user.phone = phone.trim();
    }
    user.updatedAt = new Date().toISOString();
    dbStore.update(() => { });
    dbStore.syncDocument('users', user.id, user);

    sendSuccess(res, {
      message: 'Profile updated successfully.',
      user: {
        id: user.id,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        systemRole: user.systemRole,
      },
    });
  },
};
