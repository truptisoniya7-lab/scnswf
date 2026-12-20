import { afterEach, describe, it, expect, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { emailService } from './services/email.service';
import { usersRepo } from './db';
import { hashPassword } from './utils/security';
import request from 'supertest';
import { createApp } from './app';
import { env } from './config/env';

const app = createApp();
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('SCNSWF API Health & Documentation', () => {
  it('GET /health returns healthy status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.version).toBe('1.0.0');
  });

  it('GET /api/v1/health/ returns healthy status and connected database', async () => {
    const res = await request(app).get('/api/v1/health/');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.database).toBe('connected');
  });

  it('GET /api/v1/schema/ returns OpenAPI specification JSON', async () => {
    const res = await request(app).get('/api/v1/schema/');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toContain('SCNSWF');
  });
});

describe('Public Content Endpoints', () => {
  it('GET /api/v1/programs/ returns paginated programs', async () => {
    const res = await request(app).get('/api/v1/programs/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.meta).toHaveProperty('count');
    expect(res.body.meta).toHaveProperty('page_size');
  });

  it('GET /api/v1/programs/:slug/ returns program detail', async () => {
    const res = await request(app).get('/api/v1/programs/healthcare-medical-relief/');
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe('healthcare-medical-relief');
    expect(res.body.data.title).toContain('Healthcare');
  });

  it('GET /api/v1/programs/:slug/services/ returns services', async () => {
    const res = await request(app).get('/api/v1/programs/healthcare-medical-relief/services/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/impact/metrics/ returns metrics', async () => {
    const res = await request(app).get('/api/v1/impact/metrics/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/impact/stories/ returns paginated stories', async () => {
    const res = await request(app).get('/api/v1/impact/stories/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/gallery/albums/ returns albums', async () => {
    const res = await request(app).get('/api/v1/gallery/albums/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/events/ returns events', async () => {
    const res = await request(app).get('/api/v1/events/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/partners/ returns partner organizations', async () => {
    const res = await request(app).get('/api/v1/partners/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/team/ returns team members', async () => {
    const res = await request(app).get('/api/v1/team/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /api/v1/documents/annual-reports/ returns published reports', async () => {
    const res = await request(app).get('/api/v1/documents/annual-reports/');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('Form Submissions & Validation', () => {
  it('POST /api/v1/contact/ validates and creates contact inquiry', async () => {
    const payload = {
      first_name: 'Anita',
      last_name: 'Sahoo',
      email: 'anita@example.com',
      phone: '+919876543210',
      subject: 'Inquiry regarding medical camp',
      message: 'I would like to volunteer or coordinate for the upcoming health camp.',
      newsletter_subscription: true,
    };

    const res = await request(app).post('/api/v1/contact/').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.status).toBe('new');
  });

  it('POST /api/v1/contact/ rejects invalid email with standard error envelope', async () => {
    const payload = {
      first_name: 'Anita',
      last_name: 'Sahoo',
      email: 'not-an-email',
      phone: '+919876543210',
      subject: 'Subject',
      message: 'Message content here.',
    };

    const res = await request(app).post('/api/v1/contact/').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    expect(res.body.error.details).toHaveProperty('email');
  });

  it('POST /api/v1/applications/volunteer/ accepts valid application', async () => {
    const payload = {
      name: 'Rahul Mishra',
      email: 'rahul.mishra@example.com',
      phone: '+919876501234',
      location: 'Cuttack, Odisha',
      skills: 'First Aid, Community Organizing',
      availability: 'Weekends',
      experience: '2 years volunteering with Red Cross',
      message: 'Eager to support mobile clinics.',
    };

    const res = await request(app).post('/api/v1/applications/volunteer/').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('new');
  });

  it('POST /api/v1/newsletter/subscribe/ subscribes an email', async () => {
    const res = await request(app)
      .post('/api/v1/newsletter/subscribe/')
      .send({ email: 'donor@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe('donor@example.com');
  });
});

describe('Donations API', () => {
  it('POST /api/v1/donations/ creates payment session order', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ id: 'order_testfixture', amount: 150000, currency: 'INR' }))
      .mockResolvedValueOnce(Response.json({ order_id: 'order_testfixture', amount: 150000, currency: 'INR', status: 'captured', captured: true })));
    const payload = {
      amount: 1500,
      currency: 'INR',
      is_anonymous: false,
      donor_name: 'Anita Sahoo',
      donor_email: 'anita@example.com',
    };

    const res = await request(app).post('/api/v1/donations/').send(payload);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.payment_session.order_id).toBeDefined();

    const donationId = res.body.data.id;
    const statusRes = await request(app).get(`/api/v1/donations/${donationId}/`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.amount).toBe(1500);

    // Test verifying payment
    const verifyRes = await request(app)
      .post(`/api/v1/donations/${donationId}/verify/`)
      .send({
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_testfixture',
        razorpay_signature: createHmac('sha256', env.RAZORPAY_KEY_SECRET!).update('order_testfixture|pay_test123').digest('hex'),
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('succeeded');
    expect(verifyRes.body.data.receipt_number).toBeDefined();
  });
});

describe('Authentication & Admin API', () => {
  it('POST /api/v1/accounts/auth/login/ logs in default admin', async () => {
    const res = await request(app).post('/api/v1/accounts/auth/login/').send({
      email: env.DEFAULT_ADMIN_EMAIL,
      password: env.DEFAULT_ADMIN_PASSWORD,
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('access');
    expect(res.body.data).toHaveProperty('refresh');
    expect(res.body.data.user.email).toBe(env.DEFAULT_ADMIN_EMAIL);

    const token = res.body.data.access;

    // Test authenticated /me
    const meRes = await request(app)
      .get('/api/v1/accounts/me/')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(env.DEFAULT_ADMIN_EMAIL);
    expect(meRes.body.data.role).toBe('super_admin');
  });

  it('GET /api/v1/accounts/me/ rejects unauthorized request', async () => {
    const res = await request(app).get('/api/v1/accounts/me/');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('authentication_required');
  });

  it('POST /api/v1/auth/register registers new user and issues JWT tokens', async () => {
    const newEmail = `volunteer_${Date.now()}@example.com`;
    const res = await request(app).post('/api/v1/auth/register').send({
      email: newEmail,
      password: 'SecurePassword123!',
      name: 'Priyanka Senapati',
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('access');
    expect(res.body.data).toHaveProperty('refresh');
    expect(res.body.data.user.email).toBe(newEmail);
    expect(res.body.data.user.name).toBe('Priyanka Senapati');

    // Duplicate email registration should be rejected
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      email: newEmail,
      password: 'AnotherPassword456!',
      name: 'Duplicate Attempt',
    });
    expect(dupRes.status).toBe(409);

    // Login with new user credentials
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: newEmail,
      password: 'SecurePassword123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data).toHaveProperty('access');
  });

  it('POST /api/v1/auth/forgot-password sends password reset code', async () => {
    const email = vi.spyOn(emailService, 'sendPasswordResetOtp').mockResolvedValue({ success: true });
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      email: env.DEFAULT_ADMIN_EMAIL,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.message).toBeDefined();

    expect(email).toHaveBeenCalledTimes(1);

    // Verify invalid OTP code returns 400
    const verifyRes = await request(app).post('/api/v1/auth/verify-reset-otp').send({
      email: env.DEFAULT_ADMIN_EMAIL,
      otp: '000000',
    });
    expect(verifyRes.status).toBe(400);
  });
});

describe('Session lifecycle', () => {
  const credentials = { email: env.DEFAULT_ADMIN_EMAIL, password: env.DEFAULT_ADMIN_PASSWORD };
  const profile = '/api/v1/auth/me/';
  const loginAdmin = async () => {
    const result = await request(app).post('/api/v1/accounts/auth/login/').send(credentials);
    expect(result.status).toBe(200);
    return result.body.data;
  };
  it('refreshes an active session and revokes both credentials on logout', async () => {
    const { access, refresh } = await loginAdmin();
    const renewed = await request(app).post('/api/v1/auth/refresh').send({ refresh });
    expect(renewed.status).toBe(200);
    const live = await request(app).get(profile).set('Authorization', 'Bearer ' + renewed.body.data.access);
    expect(live.status).toBe(200);
    const logout = await request(app).post('/api/v1/auth/logout').set('Authorization', 'Bearer ' + access);
    expect(logout.status).toBe(200);
    expect((await request(app).get(profile).set('Authorization', 'Bearer ' + access)).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refresh })).status).toBe(401);
  });

  it('does not expose password hashes through the admin user list', async () => {
    const { access } = await loginAdmin();
    const result = await request(app).get('/api/v1/admin/users').set('Authorization', 'Bearer ' + access);
    expect(result.status).toBe(200);
    expect(result.body.data.length).toBeGreaterThan(0);
    for (const user of result.body.data) {
      expect(user).not.toHaveProperty('passwordHash');
      expect(user).not.toHaveProperty('salt');
      expect(user).not.toHaveProperty('authVersion');
    }
  });

  it('invalidates older sessions after a password change', async () => {
    const email = 'password-lifecycle@example.invalid';
    const result = await request(app).post('/api/v1/auth/register').send({ email, password: 'SyntheticPassword123!', name: 'Password Tester' });
    expect(result.status).toBe(201);
    const { access, refresh } = result.body.data;
    const { hash, salt } = hashPassword('DifferentSyntheticPassword123!');
    usersRepo.updatePassword(usersRepo.findByEmail(email)!.id, hash, salt);
    expect((await request(app).get(profile).set('Authorization', 'Bearer ' + access)).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refresh })).status).toBe(401);
  });

  it('does not reactivate older sessions after permission or account changes', async () => {
    const email = 'lifecycle@example.invalid';
    const password = 'SyntheticPassword123!';
    const registered = await request(app).post('/api/v1/auth/register').send({ email, password, name: 'Lifecycle Tester' });
    expect(registered.status).toBe(201);
    const { access, refresh } = registered.body.data;
    const account = usersRepo.findByEmail(email)!;
    usersRepo.changeSystemRole(account.id, 'staff');
    usersRepo.changeSystemRole(account.id, 'user');
    expect((await request(app).get(profile).set('Authorization', 'Bearer ' + access)).status).toBe(401);
    const next = await request(app).post('/api/v1/auth/login').send({ email, password });
    expect(next.status).toBe(200);
    usersRepo.suspend(account.id);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refresh: next.body.data.refresh })).status).toBe(401);
    usersRepo.reactivate(account.id);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refresh })).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refresh: next.body.data.refresh })).status).toBe(401);
  });
});
