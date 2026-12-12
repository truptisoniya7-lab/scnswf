import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PAYMENT_MODE: z.enum(['test', 'live']).default('test'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  JWT_SECRET: z.string().default('scnswf-jwt-secret-key-development-2026-secure'),
  JWT_REFRESH_SECRET: z.string().default('scnswf-jwt-refresh-secret-key-development-2026-secure'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('1h'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DEFAULT_ADMIN_EMAIL: z.string().email().default('adityahota777@gmail.com'),
  DEFAULT_ADMIN_PASSWORD: z.string().default('AdminSecure@2026'),
  DATA_STORE: z.enum(['local', 'firebase']).default('local'),
  FIREBASE_PROJECT_ID: z.string().default('project-ngo-scnswf'),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_DATABASE_URL: z.string().optional(),
  // Zoho Mail / SMTP Configuration
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(465),
  SMTP_SECURE: z.coerce.boolean().default(true),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('adityahota03@gmail.com'),
  // HTTPS-based Email API (bypasses Render/cloud free tier SMTP port 465/587 blocks)
  RESEND_API_KEY: z.string().optional(),
  BREVO_API_KEY: z.string().optional(),
  BREVO_FROM: z.string().email().optional(),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.format());
    throw new Error('Environment configuration error');
  }
  const origins = parsed.data.CORS_ALLOWED_ORIGINS.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  // Always ensure production domain & local ports are allowed if configured
  if (!origins.includes('https://scnswf.vercel.app')) {
    origins.push('https://scnswf.vercel.app');
  }

  return {
    ...parsed.data,
    corsOrigins: origins,
  };
};

export const env = parseEnv();
