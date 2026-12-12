import { beforeEach, expect, it, vi } from 'vitest';
import crypto from 'crypto';
const state = vi.hoisted(() => ({ donations: [] as any[] }));
vi.mock('../config/env', () => ({ env: { PAYMENT_MODE: 'test', RAZORPAY_KEY_ID: 'rzp_test_fixture', RAZORPAY_KEY_SECRET: 'fixture-secret', DATA_STORE: 'local', NODE_ENV: 'test' } }));
vi.mock('../db/store', () => ({ dbStore: { getState: () => state, update: (fn: any) => fn(state) } }));
vi.mock('../db/firebase', () => ({ getFirestoreDb: () => null }));
import { validSignature, createOrder, confirmPayment } from './razorpay.service';
beforeEach(() => { state.donations = []; vi.unstubAllGlobals(); });
it('rejects forged and malformed HMACs', () => {
  const signature = crypto.createHmac('sha256', 'secret').update('order_a|pay_a').digest('hex');
  expect(validSignature('order_a|pay_a', signature, 'secret')).toBe(true);
  expect(validSignature('order_b|pay_a', signature, 'secret')).toBe(false);
  expect(validSignature('order_a|pay_a', 'sig_verified', 'secret')).toBe(false);
});
it('persists the provider order and test mode without exposing the secret', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'order_a', amount: 10000, currency: 'INR' }) }));
  const result = await createOrder({ amount: 100, currency: 'INR', is_anonymous: true });
  expect(state.donations[0].razorpay_order_id).toBe('order_a');
  expect(result.payment_mode).toBe('test');
  expect(JSON.stringify(result)).not.toContain('fixture-secret');
});
it('rejects mismatched amount/order and uncaptured payments; duplicate callbacks count once', async () => {
  const donation = { id: 'd1', amount: 100, currency: 'INR', payment_mode: 'test', razorpay_order_id: 'order_a', status: 'pending' } as any;
  state.donations.push(donation);
  const payment = { order_id: 'order_a', amount: 10000, currency: 'INR', status: 'captured', captured: true };
  const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
  for (const override of [{ amount: 1 }, { order_id: 'order_other' }, { status: 'authorized', captured: false }]) {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ...payment, ...override }) });
    await expect(confirmPayment(donation, 'pay_a')).rejects.toThrow();
    expect(state.donations[0].status).toBe('pending');
  }
  fetchMock.mockResolvedValue({ ok: true, json: async () => payment });
  await confirmPayment(donation, 'pay_a'); await confirmPayment(donation, 'pay_a');
  expect(state.donations).toHaveLength(1);
  expect(state.donations[0].status).toBe('succeeded');
  expect(state.donations[0].receipt_number).toMatch(/^TEST-/);
});
