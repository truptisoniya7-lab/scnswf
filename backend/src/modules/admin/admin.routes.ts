import { Router, type RequestHandler, type Request, type Response } from 'express';
import { adminController } from './admin.controller';
import { applicationsController } from '../applications/applications.controller';
import { programsController } from '../programs/programs.controller';
import { createProgramSchema, updateProgramSchema } from '../programs/programs.schema';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  userUpdateSchema,
  systemRoleUpdateSchema,
  applicationStatusSchema,
  eventRegistrationStatusSchema,
  applicationNoteSchema,
  bulkApplicationsSchema,
  assignReviewerSchema,
  manualDonationSchema,
  donationStatusSchema,
  campaignCreateSchema,
  campaignUpdateSchema,
} from './admin.schema';

const router = Router();

const asyncRoute = (handler: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req, res, next) => { void handler(req, res).catch(next); };

// Staff+ roles can access general admin panel
const staffRoles = ['staff', 'superadmin', 'super_admin', 'admin'];
const contentRoles = [...staffRoles, 'content_editor'];
const applicationRoles = [...staffRoles, 'applications_reviewer'];
const superadminRoles = ['superadmin', 'super_admin'];

// Require authentication for all admin routes
router.use(authenticate);

// ==========================================
// 1. STATS & DASHBOARD (staff+)
// ==========================================
router.get('/stats/overview', authorize(staffRoles), asyncRoute(adminController.getOverview));
router.get('/stats/registrations', authorize(staffRoles), asyncRoute(adminController.getRegistrationsChart));
router.get('/stats/donations', authorize(staffRoles), asyncRoute(adminController.getDonationsChart));
router.get('/search', authorize(staffRoles), asyncRoute(adminController.globalSearch));

// ==========================================
// 2. USERS (staff+ read/update, superadmin delete/role)
// ==========================================
router.get('/users', authorize(staffRoles), asyncRoute(adminController.listUsers));
router.get('/users/:id', authorize(staffRoles), asyncRoute(adminController.getUser));
router.patch('/users/:id', authorize(staffRoles), validateRequest({ body: userUpdateSchema }), asyncRoute(adminController.updateUser));
router.post('/users/:id/suspend', authorize(staffRoles), asyncRoute(adminController.suspendUser));
router.post('/users/:id/reactivate', authorize(staffRoles), asyncRoute(adminController.reactivateUser));
router.delete('/users/:id', authorize(superadminRoles), asyncRoute(adminController.deleteUser));
router.patch(
  '/users/:id/system-role',
  authorize(superadminRoles),
  validateRequest({ body: systemRoleUpdateSchema }),
  asyncRoute(adminController.changeSystemRole)
);

// ==========================================
// 3. APPLICATIONS (staff+)
// ==========================================
router.get('/applications', authorize(applicationRoles), asyncRoute(adminController.listApplications));
// Partnership requests have their own collection; do not mix them with member approvals.
router.get('/partnership-requests', authorize(applicationRoles), asyncRoute(applicationsController.listPartnership));
router.get('/applications/:id', authorize(applicationRoles), asyncRoute(adminController.getApplication));
router.patch(
  '/applications/:id/status',
  authorize(applicationRoles),
  validateRequest({ body: applicationStatusSchema }),
  asyncRoute(adminController.updateApplicationStatus)
);
router.post(
  '/applications/:id/notes',
  authorize(applicationRoles),
  validateRequest({ body: applicationNoteSchema }),
  asyncRoute(adminController.addApplicationNote)
);
router.post(
  '/applications/bulk',
  authorize(applicationRoles),
  validateRequest({ body: bulkApplicationsSchema }),
  asyncRoute(adminController.bulkApplications)
);
router.patch(
  '/applications/:id/assign',
  authorize(applicationRoles),
  validateRequest({ body: assignReviewerSchema }),
  asyncRoute(adminController.assignApplicationReviewer)
);
router.delete('/applications/:id', authorize(applicationRoles), asyncRoute(adminController.deleteApplication));
router.get('/event-registrations/pending', authorize(staffRoles), asyncRoute(adminController.listPendingEventRegistrations));
router.patch('/event-registrations/:userId/:eventId', authorize(staffRoles), validateRequest({ body: eventRegistrationStatusSchema }), asyncRoute(adminController.updateEventRegistrationStatus));

// ==========================================
// 4. DONATIONS (staff+)
// ==========================================
router.get('/donations', authorize(staffRoles), asyncRoute(adminController.listDonations));
router.get('/donations/:id', authorize(staffRoles), asyncRoute(adminController.getDonation));
router.post(
  '/donations',
  authorize(staffRoles),
  validateRequest({ body: manualDonationSchema }),
  asyncRoute(adminController.createManualDonation)
);
router.patch(
  '/donations/:id/status',
  authorize(staffRoles),
  validateRequest({ body: donationStatusSchema }),
  asyncRoute(adminController.updateDonationStatus)
);
router.post('/donations/:id/resend-receipt', authorize(staffRoles), asyncRoute(adminController.resendDonationReceipt));

// ==========================================
// 4B. FUNDRAISING & CAMPAIGNS (staff+)
// ==========================================
router.get('/fundraising/dashboard', authorize(staffRoles), asyncRoute(adminController.getFundraisingDashboard));
router.get('/campaigns', authorize(staffRoles), asyncRoute(adminController.listCampaigns));
router.post(
  '/campaigns',
  authorize(staffRoles),
  validateRequest({ body: campaignCreateSchema }),
  asyncRoute(adminController.createCampaign)
);
router.patch(
  '/campaigns/:id',
  authorize(staffRoles),
  validateRequest({ body: campaignUpdateSchema }),
  asyncRoute(adminController.updateCampaign)
);
router.post('/campaigns/:id/toggle-status', authorize(staffRoles), asyncRoute(adminController.toggleCampaignStatus));

// ==========================================
// 5. CONTENT (staff+ read/create, superadmin delete)
// ==========================================
router.get('/content/:type', authorize(contentRoles), asyncRoute(adminController.listContent));
router.post('/content/programs', authorize(contentRoles), validateRequest({ body: createProgramSchema }), asyncRoute(programsController.create));
router.patch('/content/programs/:id', authorize(contentRoles), validateRequest({ body: updateProgramSchema }), asyncRoute(programsController.update));
router.post('/content/:type', authorize(contentRoles), asyncRoute(adminController.createContent));
router.delete('/content/:type/:id', authorize(superadminRoles), asyncRoute(adminController.deleteContent));

// ==========================================
// 6. AUDIT LOG (superadmin only)
// ==========================================
router.get('/audit', authorize(superadminRoles), asyncRoute(adminController.listAudit));
router.get('/audit/:id', authorize(superadminRoles), asyncRoute(adminController.getAudit));

// ==========================================
// 7. SETTINGS & STAFF (superadmin only)
// ==========================================
router.get('/settings', authorize(superadminRoles), asyncRoute(adminController.getSettings));
router.get('/staff', authorize(staffRoles), asyncRoute(adminController.listStaff));

// ==========================================
// 8. CSV EXPORT (staff+)
// ==========================================
router.get('/export/:entity.csv', authorize(staffRoles), asyncRoute(adminController.exportCsv));

export default router;
