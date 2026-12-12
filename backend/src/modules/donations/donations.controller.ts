import { env } from '../../config/env';
import { createOrder, findDonation, confirmPayment, validSignature, paymentConfig, paymentError } from '../../services/razorpay.service';
import { Request, Response } from 'express';
import { donationsRepo, auditRepo } from '../../db';
import { sendSuccess, sendError } from '../../utils/response';

export const donationsController = {
  create: async (req: Request, res: Response): Promise<void> => {
    sendSuccess(res, await createOrder(req.body), 201);
  },

  getStatus: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const donation = await findDonation(id);

    if (!donation) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }

    sendSuccess(res, {
      payment_mode: donation.payment_mode,
      id: donation.id,
      amount: donation.amount,
      currency: donation.currency,
      status: donation.status,
      receipt_number: donation.status === 'succeeded' ? donation.receipt_number : null,
      created_at: donation.created_at,
    });
  },

  verifyPayment: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const donation = await findDonation(id);

    if (!donation) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }

    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
    const { secret } = paymentConfig();
    if (!donation.razorpay_order_id || razorpay_order_id !== donation.razorpay_order_id ||
        !validSignature(`${donation.razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature, secret)) {
      paymentError('Invalid payment signature.');
    }
    sendSuccess(res, await confirmPayment(donation, razorpay_payment_id));
  },
  handleWebhook: async (req: Request, res: Response): Promise<void> => {
    const rawBody = (req as any).rawBody;
    if (req.params.provider !== 'razorpay' || !env.RAZORPAY_WEBHOOK_SECRET || !rawBody ||
        !validSignature(rawBody, req.get('x-razorpay-signature') || '', env.RAZORPAY_WEBHOOK_SECRET)) {
      paymentError('Invalid webhook signature.', 401);
    }
    if (req.body.event === 'payment.captured' || req.body.event === 'order.paid') {
      const payment = req.body.payload?.payment?.entity;
      const donationId = payment?.notes?.donation_id || req.body.payload?.order?.entity?.receipt;
      if (!donationId || !payment?.id) paymentError('Missing payment reference.');
      await confirmPayment(await findDonation(donationId), payment.id);
    }
    sendSuccess(res, { received: true });
  },

  listAdmin: async (_req: Request, res: Response): Promise<void> => {
    const items = donationsRepo.findAll();
    sendSuccess(res, items);
  },

  refund: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const donation = await findDonation(id);

    if (!donation) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }

    sendError(res, 409, 'provider_refund_required', 'Issue refunds through Razorpay Dashboard. This action cannot refund money.');
  },
};
