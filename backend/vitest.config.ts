import crypto from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    env: {
      NODE_ENV: 'test', DATA_STORE: 'local', FIREBASE_PROJECT_ID: '',
      JWT_SECRET: crypto.randomBytes(48).toString('hex'),
      JWT_REFRESH_SECRET: crypto.randomBytes(48).toString('hex'),
      DEFAULT_ADMIN_EMAIL: 'admin@example.invalid',
      DEFAULT_ADMIN_PASSWORD: crypto.randomBytes(32).toString('hex'),
      BOOTSTRAP_ADMIN: 'true',
      PAYMENT_MODE: 'test', RAZORPAY_KEY_ID: 'rzp_test_localfixture', RAZORPAY_KEY_SECRET: 'local-test-fixture',
      SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '', BREVO_API_KEY: '', RESEND_API_KEY: '', SENDGRID_API_KEY: '',
    },
    environment: 'node',
    include: ['src/**/*.test.ts'],
    testTimeout: 10000,
  },
});
