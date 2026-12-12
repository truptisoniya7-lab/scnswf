import { z } from 'zod';

export const createDonationSchema = z.object({
  program_id: z.string().max(100).nullable().optional(),
  amount: z.number().min(100).max(500000).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.000001, 'Use at most two decimal places.'),
  currency: z.literal('INR').default('INR'),
  is_anonymous: z.boolean().default(false),
  donor_name: z.string().max(150).nullable().optional(),
  donor_email: z.string().email().nullable().optional(),
  donor_phone: z.string().max(20).nullable().optional(),
});

export const donationWebhookSchema = z.object({
  event: z.string().optional(),
  payload: z.record(z.unknown()).optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});
