import { z } from 'zod';

export const userUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  registrationRole: z.enum(['internship', 'donor', 'volunteer']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export const systemRoleUpdateSchema = z.object({
  systemRole: z.enum(['user', 'staff', 'superadmin']),
});

export const applicationStatusSchema = z.object({
  status: z.enum(['pending', 'under_review', 'approved', 'rejected']),
  reason: z.string().optional(),
  startDate: z.string().date().optional(),
});

export const eventRegistrationStatusSchema = z.object({ status: z.enum(['confirmed', 'rejected']) });

export const applicationNoteSchema = z.object({
  text: z.string().min(1, 'Note content cannot be empty'),
});

export const bulkApplicationsSchema = z.object({
  ids: z.array(z.string()).min(1),
  action: z.enum(['approve', 'reject']),
  reason: z.string().optional(),
});

export const assignReviewerSchema = z.object({
  reviewerEmail: z.string().email('Valid reviewer email is required'),
  reviewerName: z.string().optional(),
});

export const manualDonationSchema = z.object({
  donor_name: z.string().min(1, 'Donor name is required'),
  donor_email: z.string().email('Valid donor email is required'),
  donor_phone: z.string().optional(),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  currency: z.string().default('INR'),
  method: z.enum(['cash', 'bank_transfer', 'cheque', 'online']).default('cash'),
  notes: z.string().optional(),
  program_id: z.string().optional().nullable(),
  campaign_id: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  is_anonymous: z.boolean().optional(),
});

export const donationStatusSchema = z.object({
  status: z.enum(['pending', 'succeeded', 'failed', 'refunded']),
});

export const campaignCreateSchema = z.object({
  title: z.string().min(3, 'Campaign title must be at least 3 characters').max(140),
  description: z.string().min(10, 'Description must be at least 10 characters').max(600),
  category: z.string().min(2).max(60).default('Healthcare'),
  target_amount: z.coerce.number().positive('Target amount must be greater than 0'),
  currency: z.string().default('INR'),
  start_date: z.string().min(4, 'Start date is required'),
  end_date: z.string().min(4, 'End date is required'),
  status: z.enum(['active', 'paused', 'completed']).default('active'),
  is_featured: z.boolean().optional().default(true),
});

export const campaignUpdateSchema = campaignCreateSchema.partial();

export const settingsUpdateSchema = z.object({
  siteName: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  donationNotice: z.string().optional(),
});
