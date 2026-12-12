import { RequestHandler, Router } from 'express';
import { donationsController } from './donations.controller';
import { validateRequest } from '../../middleware/validate';
import { createDonationSchema, verifyPaymentSchema } from './donations.schema';
import { formLimiter } from '../../middleware/rateLimiter';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const safe = (handler: RequestHandler): RequestHandler => (req, res, next) => { Promise.resolve(handler(req, res, next)).catch(next); };

// Public routes
router.post('/', formLimiter, validateRequest({ body: createDonationSchema }), safe(donationsController.create));
router.get('/:id', safe(donationsController.getStatus));
router.get('/:id/', safe(donationsController.getStatus));
router.post('/:id/verify', formLimiter, validateRequest({ body: verifyPaymentSchema }), safe(donationsController.verifyPayment));
router.post('/:id/verify/', formLimiter, validateRequest({ body: verifyPaymentSchema }), safe(donationsController.verifyPayment));
router.post('/webhook/:provider', safe(donationsController.handleWebhook));
router.post('/webhook/:provider/', safe(donationsController.handleWebhook));

export const adminDonationsRouter = Router();
adminDonationsRouter.use(authenticate, authorize(['super_admin']));

adminDonationsRouter.get('/', safe(donationsController.listAdmin));
adminDonationsRouter.post('/:id/refund', safe(donationsController.refund));
adminDonationsRouter.post('/:id/refund/', safe(donationsController.refund));

export default router;
