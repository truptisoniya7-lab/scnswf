import crypto from 'crypto';
import { env } from '../config/env';
import { dbStore } from '../db/store';
import { getFirestoreDb } from '../db/firebase';
import type { Donation } from '../types';

export function paymentError(message: string, statusCode = 400): never {
  throw Object.assign(new Error(message), { statusCode, code: 'payment_error' });
}

export function validSignature(message: string | Buffer, signature: string, secret: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac('sha256', secret).update(message).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export function paymentConfig() {
  if (!env.RAZORPAY_KEY_ID?.startsWith(`rzp_${env.PAYMENT_MODE}_`) || !env.RAZORPAY_KEY_SECRET) {
    paymentError('Payment gateway is not configured for the selected mode.', 503);
  }
  return { key: env.RAZORPAY_KEY_ID!, secret: env.RAZORPAY_KEY_SECRET! };
}

async function api(path: string, body?: unknown) {
  const { key, secret } = paymentConfig();
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) paymentError('Payment provider request failed. Please try again or contact support.', 502);
  return response.json() as Promise<any>;
}

async function save(donation: Donation) {
  // Await durable writes before returning a checkout or acknowledging a payment.
  if (env.DATA_STORE === 'firebase') {
    const db = getFirestoreDb();
    if (!db) paymentError('Payment storage is unavailable.', 503);
    await db!.collection('donations').doc(donation.id).set(donation);
  } else if (env.NODE_ENV === 'production') {
    paymentError('Persistent Firebase storage is required for hosted payments.', 503);
  }
  dbStore.update(state => {
    const index = state.donations.findIndex(d => d.id === donation.id);
    if (index < 0) state.donations.push(donation); else state.donations[index] = donation;
  });
}

export async function findDonation(id: string): Promise<Donation> {
  let donation = dbStore.getState().donations.find(d => d.id === id);
  if (env.DATA_STORE === 'firebase') {
    const db = getFirestoreDb();
    if (!db) paymentError('Payment storage is unavailable.', 503);
    donation = (await db!.collection('donations').doc(id).get()).data() as Donation | undefined;
  }
  if (!donation || donation.is_deleted) paymentError('Donation not found.', 404);
  return donation!;
}

export async function createOrder(input: any) {
  const { key } = paymentConfig();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const donation: Donation = {
    ...input, id, program_id: input.program_id || null,
    donor_name: input.is_anonymous ? null : input.donor_name || null,
    donor_email: input.donor_email || null, donor_phone: input.donor_phone || null,
    status: 'pending', receipt_number: null, is_deleted: false,
    created_at: now, updated_at: now, payment_mode: env.PAYMENT_MODE,
  };
  await save(donation);
  const order = await api('orders', { amount: Math.round(input.amount * 100), currency: 'INR', receipt: id, notes: { donation_id: id } });
  if (!order.id || order.amount !== Math.round(input.amount * 100) || order.currency !== 'INR') paymentError('Invalid payment order.', 502);
  donation.razorpay_order_id = order.id;
  await save(donation);
  return { id, status: donation.status, payment_mode: env.PAYMENT_MODE, payment_session: {
    provider: 'razorpay', order_id: order.id,
    checkout_params: { key, amount: order.amount, currency: 'INR', order_id: order.id, name: 'SCNSWF Foundation', description: env.PAYMENT_MODE === 'test' ? 'TEST donation - no real money' : 'Donation' },
  } };
}

export async function confirmPayment(donation: Donation, paymentId: string) {
  if (donation.payment_mode !== env.PAYMENT_MODE || !donation.razorpay_order_id) paymentError('Payment mode or order mismatch.');
  const payment = await api(`payments/${encodeURIComponent(paymentId)}`);
  if (payment.order_id !== donation.razorpay_order_id || payment.amount !== Math.round(donation.amount * 100) || payment.currency !== donation.currency) paymentError('Payment does not match this donation.');
  if (payment.status !== 'captured' || payment.captured !== true) paymentError('Payment is not captured yet. Please check again shortly.', 409);
  // Repeated callbacks/webhooks update the same record, never increment a counter.
  const current = await findDonation(donation.id);
  if (current.status === 'refunded') return current;
  if (current.razorpay_payment_id && current.razorpay_payment_id !== paymentId) paymentError('A different payment is already recorded.');
  const updated: Donation = { ...current, status: 'succeeded', razorpay_payment_id: paymentId,
    receipt_number: `${donation.payment_mode === 'test' ? 'TEST' : 'SCNSWF'}-${donation.id}`, updated_at: new Date().toISOString() };
  await save(updated);
  return updated;
}
