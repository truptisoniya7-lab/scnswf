import { Request, Response } from 'express';
import { env } from '../../config/env';
import {
  usersRepo,
  applicationsRepo,
  donationsRepo,
  campaignsRepo,
  programsRepo,
  eventsRepo,
  galleryRepo,
  impactRepo,
  auditRepo,
  dbStore,
} from '../../db';
import { sendSuccess, sendPaginated, sendError } from '../../utils/response';
import { emailService } from '../../services/email.service';
import type { User } from '../../types';
import { programDetails } from '../programs/programs.controller';

function publicUser(user: User | null) {
  if (!user) return null;
  const { passwordHash: _hash, salt: _salt, authVersion: _version, ...profile } = user;
  return profile;
}

export const adminController = {
  // ==========================================
  // 1. DASHBOARD & STATS
  // ==========================================
  getOverview: async (req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const users = state.users || [];
    const totalUsers = users.length;
    const newUsersThisMonth = users.filter((u) => new Date(u.createdAt) >= firstDayOfMonth).length;

    // Applications
    const volApps = state.volunteerApplications || [];
    const internApps = state.internshipApplications || [];
    const pendingVol = volApps.filter((a) => !a.is_deleted && (a.status === 'new' || (a.status as string) === 'pending')).length;
    const pendingIntern = internApps.filter((a) => !a.is_deleted && (a.status === 'new' || (a.status as string) === 'pending')).length;
    const pendingApplications = pendingVol + pendingIntern;

    // Donations this month
    const donations = (state.donations || []).filter((d) => !d.is_deleted && d.payment_mode !== 'test' && d.status === 'succeeded');
    const thisMonthDonations = donations.filter((d) => new Date(d.created_at) >= firstDayOfMonth);
    const donationsThisMonthAmount = thisMonthDonations.reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const donationsThisMonthCount = thisMonthDonations.length;
    const totalDonationsAmount = donations.reduce((acc, curr) => acc + (curr.amount || 0), 0);

    // Recent activity: last 10 audit logs and 5 newest pending applications
    const recentAudit = [...(state.auditLogs || [])]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    const unifiedApps = applicationsRepo.findAllUnified({ status: 'pending', pageSize: 5 });

    sendSuccess(res, {
      totalUsers,
      newUsersThisMonth,
      pendingApplications,
      donationsThisMonthAmount,
      donationsThisMonthCount,
      totalDonationsAmount,
      recentAudit,
      recentApplications: unifiedApps.data,
    });
  },

  getRegistrationsChart: async (req: Request, res: Response): Promise<void> => {
    const days = parseInt(req.query.days as string, 10) || 30;
    const state = dbStore.getState();
    const users = state.users || [];
    const now = Date.now();
    const cutoff = now - days * 24 * 60 * 60 * 1000;

    // Group by date
    const dateMap: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      dateMap[key] = 0;
    }

    users.forEach((u) => {
      const uTime = new Date(u.createdAt).getTime();
      if (uTime >= cutoff) {
        const key = u.createdAt.split('T')[0];
        if (dateMap[key] !== undefined) {
          dateMap[key] += 1;
        }
      }
    });

    const timeline = Object.entries(dateMap).map(([date, count]) => ({ date, count }));

    // Role breakdown
    const roleCounts = {
      volunteer: 0,
      internship: 0,
      donor: 0,
      other: 0,
    };

    users.forEach((u) => {
      const regRole = u.registrationRole || (u.role as string);
      if (regRole === 'volunteer') roleCounts.volunteer++;
      else if (regRole === 'internship') roleCounts.internship++;
      else if (regRole === 'donor') roleCounts.donor++;
      else roleCounts.other++;
    });

    sendSuccess(res, {
      timeline,
      roles: [
        { name: 'Volunteers', value: roleCounts.volunteer },
        { name: 'Interns', value: roleCounts.internship },
        { name: 'Donors', value: roleCounts.donor },
      ],
    });
  },

  getDonationsChart: async (req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const donations = (state.donations || []).filter((d) => !d.is_deleted && d.payment_mode !== 'test' && d.status === 'succeeded');

    // Last 6 months bar chart
    const monthMap: Record<string, { month: string; amount: number; count: number }> = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleString('default', { month: 'short' });
      monthMap[key] = { month: monthLabel, amount: 0, count: 0 };
    }

    donations.forEach((d) => {
      const date = new Date(d.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (monthMap[key]) {
        monthMap[key].amount += d.amount || 0;
        monthMap[key].count += 1;
      }
    });

    sendSuccess(res, Object.values(monthMap));
  },

  // ==========================================
  // 2. USERS MANAGEMENT
  // ==========================================
  listUsers: async (req: Request, res: Response): Promise<void> => {
    const { q, role, systemRole, status, verified, page, pageSize } = req.query;
    const parsedPage = parseInt(page as string, 10) || 1;
    const parsedPageSize = parseInt(pageSize as string, 10) || 25;
    const isVerified = verified !== undefined ? verified === 'true' : undefined;

    const result = usersRepo.findAll({
      q: q as string,
      role: role as string,
      systemRole: systemRole as string,
      status: status as string,
      verified: isVerified,
      page: parsedPage,
      pageSize: parsedPageSize,
    });

    sendPaginated(res, result.data.map(publicUser), result.meta);
  },

  getUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const user = usersRepo.findById(id);
    if (!user) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    const state = dbStore.getState();
    const normalizedEmail = user.email.toLowerCase().trim();

    // Linked applications
    const volApps = (state.volunteerApplications || []).filter((a) => a.email.toLowerCase() === normalizedEmail);
    const internApps = (state.internshipApplications || []).filter((a) => a.email.toLowerCase() === normalizedEmail);
    const linkedDonations = (state.donations || []).filter(
      (d) => d.donor_email?.toLowerCase() === normalizedEmail || d.id === user.id
    );

    sendSuccess(res, {
      user: publicUser(user),
      linkedApplications: {
        volunteer: volApps,
        internship: internApps,
      },
      linkedDonations,
    });
  },

  updateUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { name, phone, registrationRole, status } = req.body;

    const existing = usersRepo.findById(id);
    if (!existing) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    if (status === 'suspended' && (existing.role === 'super_admin' || existing.systemRole === 'superadmin')) {
      sendError(res, 403, 'forbidden', 'Cannot suspend a superadmin account.');
      return;
    }
    const updated = usersRepo.update(id, {
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(registrationRole !== undefined ? { registrationRole } : {}),
      ...(status !== undefined ? { status, isActive: status === 'active' } : {}),
    });
    await dbStore.flushAuthWrites('users', id);

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'user.update',
      entity_type: 'User',
      entity_id: id,
      details: { before: publicUser(existing), after: publicUser(updated) },
    });

    sendSuccess(res, publicUser(updated));
  },

  suspendUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const target = usersRepo.findById(id);
    if (!target) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    if (target.role === 'super_admin' || target.systemRole === 'superadmin') {
      sendError(res, 403, 'forbidden', 'Cannot suspend a superadmin account.');
      return;
    }

    const updated = usersRepo.suspend(id);
    await dbStore.flushAuthWrites('users', id);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'user.suspend',
      entity_type: 'User',
      entity_id: id,
      details: { targetEmail: target.email },
    });

    sendSuccess(res, { message: 'User suspended successfully.', user: publicUser(updated) });
  },

  reactivateUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const target = usersRepo.findById(id);
    if (!target) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    const updated = usersRepo.reactivate(id);
    await dbStore.flushAuthWrites('users', id);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'user.reactivate',
      entity_type: 'User',
      entity_id: id,
      details: { targetEmail: target.email },
    });

    sendSuccess(res, { message: 'User reactivated successfully.', user: publicUser(updated) });
  },

  deleteUser: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const target = usersRepo.findById(id);
    if (!target) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    if (target.role === 'super_admin' || target.systemRole === 'superadmin') {
      sendError(res, 403, 'forbidden', 'Cannot delete a superadmin account.');
      return;
    }

    usersRepo.delete(id);
    await dbStore.flushAuthWrites('users', id);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'user.delete',
      entity_type: 'User',
      entity_id: id,
      details: { targetEmail: target.email },
    });

    sendSuccess(res, { message: 'User deleted permanently.' });
  },

  changeSystemRole: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { systemRole } = req.body;

    const target = usersRepo.findById(id);
    if (!target) {
      sendError(res, 404, 'not_found', 'User not found.');
      return;
    }

    const updated = usersRepo.changeSystemRole(id, systemRole);
    await dbStore.flushAuthWrites('users', id);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'user.change_system_role',
      entity_type: 'User',
      entity_id: id,
      details: { targetEmail: target.email, previousRole: target.systemRole, newRole: systemRole },
    });

    sendSuccess(res, { message: `System role changed to ${systemRole}.`, user: publicUser(updated) });
  },

  // ==========================================
  // 3. APPLICATIONS MANAGEMENT
  // ==========================================
  listApplications: async (req: Request, res: Response): Promise<void> => {
    const { type, status, q, startDate, endDate, sortBy, sortDir, page, pageSize } = req.query;
    const parsedPage = parseInt(page as string, 10) || 1;
    const parsedPageSize = parseInt(pageSize as string, 10) || 25;

    const result = applicationsRepo.findAllUnified({
      type: type as string,
      status: status as string,
      q: q as string,
      startDate: startDate as string,
      endDate: endDate as string,
      sortBy: sortBy as string,
      sortDir: sortDir === 'asc' ? 'asc' : 'desc',
      page: parsedPage,
      pageSize: parsedPageSize,
    });

    res.status(200).json({
      data: result.data,
      meta: result.meta,
      summary: result.summary,
    });
  },

  getApplication: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const app = applicationsRepo.findUnifiedById(id);
    if (!app) {
      sendError(res, 404, 'not_found', 'Application not found.');
      return;
    }
    sendSuccess(res, app);
  },

  updateApplicationStatus: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { status, reason, startDate } = req.body;

    const app = applicationsRepo.findUnifiedById(id);
    if (!app) {
      sendError(res, 404, 'not_found', 'Application not found.');
      return;
    }

    const actor = req.user?.email || 'Admin';
    const updated = applicationsRepo.updateUnifiedStatus(id, status, actor, reason?.trim() || undefined, startDate);

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `application.${status}`,
      entity_type: 'Application',
      entity_id: id,
      details: { previousStatus: app.status, newStatus: status, reason: reason || null, startDate: status === 'approved' ? startDate || null : null },
    });

    // Fire email notification to applicant
    if (status === 'approved') {
      emailService.sendGenericEmail({
        toEmail: app.email,
        subject: `Your ${app.type === 'internship' ? 'Internship' : 'Volunteer'} Application has been Approved!`,
        bodyText: `Dear ${app.applicantName},\n\nWe are pleased to inform you that your application for the ${app.type} program at Suresh Chandra Nayak Social Welfare Foundation has been approved!\n\nYour start date is ${updated?.start_date || startDate || new Date().toISOString().slice(0, 10)}.\n\nOur team will contact you with next steps.\n\nWarm regards,\nSCNSWF Team`,
      }).catch((e: any) => console.warn('[Email] App approved email warning:', e));
    } else if (status === 'rejected') {
      const reasonLine = reason?.trim() ? `\n\nReason: ${reason.trim()}` : '';
      emailService.sendGenericEmail({
        toEmail: app.email,
        subject: `Update regarding your ${app.type === 'internship' ? 'Internship' : 'Volunteer'} Application`,
        bodyText: `Dear ${app.applicantName},\n\nThank you for your interest in SCNSWF. At this time, we are unable to accept your application.${reasonLine}\n\nWe encourage you to apply again in the future.\n\nWarm regards,\nSCNSWF Team`,
      }).catch((e: any) => console.warn('[Email] App rejected email warning:', e));
    }

    sendSuccess(res, { message: `Application marked as ${status}.`, application: updated });
  },

  listPendingEventRegistrations: async (_req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const events = new Map((state.events || []).map((event: any) => [event.id, event]));
    const registrations = Object.entries(state.userPortalData || {}).flatMap(([userId, data]: [string, any]) =>
      (data.eventRegistrations || []).filter((registration: any) => registration.status === 'pending').map((registration: any) => ({
        userId,
        eventId: registration.eventId,
        registeredAt: registration.registeredAt,
        event: events.get(registration.eventId) || null,
        user: usersRepo.findById(userId) || null,
      }))
    );
    sendSuccess(res, registrations);
  },

  updateEventRegistrationStatus: async (req: Request, res: Response): Promise<void> => {
    const { userId, eventId } = req.params;
    const { status } = req.body;
    const state = dbStore.getState();
    const data = state.userPortalData?.[userId];
    const registration = data?.eventRegistrations?.find((item: any) => item.eventId === eventId);
    if (!registration) {
      sendError(res, 404, 'not_found', 'Event registration not found.');
      return;
    }
    registration.status = status;
    registration.reviewedAt = new Date().toISOString();
    registration.reviewedBy = req.user?.email || 'Staff';
    data.joinedEventIds = data.joinedEventIds || [];
    if (status === 'confirmed' && !data.joinedEventIds.includes(eventId)) data.joinedEventIds.push(eventId);
    if (status === 'rejected') data.joinedEventIds = data.joinedEventIds.filter((id: string) => id !== eventId);
    const event = (state.events || []).find((item: any) => item.id === eventId);
    data.activities = [{ id: `act-${Date.now()}`, text: `Event registration ${status}: ${event?.title || eventId}`, timestamp: new Date().toLocaleDateString('en-IN') }, ...(data.activities || [])];
    dbStore.update(() => { });
    dbStore.syncDocument('userPortalData', userId, data);
    auditRepo.log({ actor_user_id: req.user?.userId || 'staff', actor_email: req.user?.email || 'Staff', action: `event_registration.${status}`, entity_type: 'Event', entity_id: eventId, details: { userId } });
    sendSuccess(res, { message: `Event registration ${status}.`, registration });
  },

  assignApplicationReviewer: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { reviewerEmail, reviewerName } = req.body;
    const actor = req.user?.email || 'Admin';

    const existing = applicationsRepo.findUnifiedById(id);
    if (!existing) {
      sendError(res, 404, 'not_found', 'Application not found.');
      return;
    }

    const updated = applicationsRepo.assignReviewer(id, reviewerEmail, reviewerName, actor);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'application.assign_reviewer',
      entity_type: 'Application',
      entity_id: id,
      details: { reviewerEmail, reviewerName },
    });

    sendSuccess(res, { message: `Reviewer assigned to ${reviewerName || reviewerEmail}.`, application: updated });
  },

  deleteApplication: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const existing = applicationsRepo.findUnifiedById(id);
    if (!existing) {
      sendError(res, 404, 'not_found', 'Application not found.');
      return;
    }

    applicationsRepo.softDeleteUnified(id);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'application.delete',
      entity_type: 'Application',
      entity_id: id,
      details: { applicantName: existing.applicantName, email: existing.email, type: existing.type },
    });

    sendSuccess(res, { message: 'Application deleted.' });
  },

  addApplicationNote: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { text } = req.body;
    const authorId = req.user?.userId || 'admin';
    const authorName = req.user?.name || req.user?.email || 'Admin Staff';

    const note = applicationsRepo.addUnifiedNote(id, authorId, authorName, text);
    if (!note) {
      sendError(res, 404, 'not_found', 'Application not found.');
      return;
    }

    auditRepo.log({
      actor_user_id: authorId,
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'application.add_note',
      entity_type: 'Application',
      entity_id: id,
      details: { noteId: note.id },
    });

    sendSuccess(res, note, 201);
  },

  bulkApplications: async (req: Request, res: Response): Promise<void> => {
    const { ids, action, reason } = req.body;
    const actor = req.user?.email || 'Admin';
    const targetStatus = action === 'approve' ? 'approved' : 'rejected';

    const results = ids.map((id: string) => {
      return applicationsRepo.updateUnifiedStatus(id, targetStatus, actor, reason);
    });

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `application.bulk_${action}`,
      entity_type: 'Application',
      entity_id: 'multiple',
      details: { count: ids.length, action, reason },
    });

    sendSuccess(res, { message: `Successfully updated ${results.filter(Boolean).length} applications.` });
  },

  // ==========================================
  // 4. DONATIONS MANAGEMENT
  // ==========================================
  listDonations: async (req: Request, res: Response): Promise<void> => {
    const { status, campaignId, category, q, startDate, endDate, minAmount, maxAmount, page, pageSize } = req.query;
    const parsedPage = parseInt(page as string, 10) || 1;
    const parsedPageSize = parseInt(pageSize as string, 10) || 25;

    const result = donationsRepo.findAllFiltered({
      status: status as string,
      campaignId: campaignId as string,
      category: category as string,
      q: q as string,
      startDate: startDate as string,
      endDate: endDate as string,
      minAmount: minAmount ? parseFloat(minAmount as string) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount as string) : undefined,
      page: parsedPage,
      pageSize: parsedPageSize,
    });

    // Summary strip excluding Razorpay test transactions (per RAZORPAY_SETUP.md)
    const state = dbStore.getState();
    const activeDonations = (state.donations || []).filter((d) => !d.is_deleted && d.payment_mode !== 'test' && d.status === 'succeeded');
    const totalAmount = activeDonations.reduce((sum, d) => sum + (d.amount || 0), 0);
    const totalCount = activeDonations.length;

    res.status(200).json({
      data: result.data,
      meta: result.meta,
      summary: {
        totalAmount,
        totalCount,
      },
    });
  },

  getDonation: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const donation = donationsRepo.findById(id);
    if (!donation) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }
    sendSuccess(res, donation);
  },

  createManualDonation: async (req: Request, res: Response): Promise<void> => {
    const { donor_name, donor_email, donor_phone, amount, currency, method, notes, program_id, campaign_id, category, is_anonymous } = req.body;

    const donation = donationsRepo.createManual({
      donor_name,
      donor_email,
      donor_phone,
      amount,
      currency,
      method,
      notes,
      program_id,
      campaign_id,
      category,
      is_anonymous,
    });

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'donation.create_manual',
      entity_type: 'Donation',
      entity_id: donation.id,
      details: { amount, donor_name: is_anonymous ? 'Anonymous' : donor_name, donor_email, method, campaign_id, category },
    });

    // Dispatch receipt
    emailService.sendGenericEmail({
      toEmail: donor_email,
      subject: `Donation Receipt - SCNSWF Foundation (#${donation.receipt_number})`,
      bodyText: `Dear ${donor_name},\n\nThank you for your generous contribution of ₹${amount} to Suresh Chandra Nayak Social Welfare Foundation.\n\nReceipt Number: ${donation.receipt_number}\nDate: ${new Date(donation.created_at).toLocaleDateString()}\nStatus: Confirmed (${method})\n\nWith gratitude,\nSCNSWF Team`,
    }).catch((e: any) => console.warn('[Email] Receipt email warning:', e));

    sendSuccess(res, donation, 201);
  },

  updateDonationStatus: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { status } = req.body;

    if (donationsRepo.findById(id)?.razorpay_order_id) {
      sendError(res, 409, 'provider_managed', 'Razorpay payment status is managed by verified payment events.');
      return;
    }
    const updated = donationsRepo.updateStatus(id, status);
    if (!updated) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `donation.status_${status}`,
      entity_type: 'Donation',
      entity_id: id,
      details: { newStatus: status },
    });

    sendSuccess(res, updated);
  },

  resendDonationReceipt: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const donation = donationsRepo.findById(id);
    if (!donation) {
      sendError(res, 404, 'not_found', 'Donation not found.');
      return;
    }

    if (!donation.donor_email) {
      sendError(res, 400, 'no_email', 'Donation record does not have an associated email address.');
      return;
    }

    await emailService.sendGenericEmail({
      toEmail: donation.donor_email,
      subject: `Duplicate Receipt - SCNSWF Foundation (#${donation.receipt_number})`,
      bodyText: `Dear ${donation.donor_name || 'Supporter'},\n\nHere is your receipt for your donation of ₹${donation.amount}.\n\nReceipt Number: ${donation.receipt_number}\nDate: ${new Date(donation.created_at).toLocaleDateString()}\nStatus: ${donation.status}\n\nSCNSWF Foundation`,
    });

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'donation.resend_receipt',
      entity_type: 'Donation',
      entity_id: id,
      details: { sentTo: donation.donor_email },
    });

    sendSuccess(res, { message: `Receipt successfully sent to ${donation.donor_email}.` });
  },

  // ==========================================
  // 4B. FUNDRAISING DASHBOARD & CAMPAIGNS
  // ==========================================
  getFundraisingDashboard: async (req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const campaigns = campaignsRepo.findAll();
    const requestedCampaignId = typeof req.query.campaignId === 'string' ? req.query.campaignId : undefined;
    const range = (typeof req.query.range === 'string' ? req.query.range : 'daily') as 'daily' | 'weekly' | 'monthly';
    const startDateParam = typeof req.query.startDate === 'string' && req.query.startDate ? req.query.startDate : undefined;
    const endDateParam = typeof req.query.endDate === 'string' && req.query.endDate ? req.query.endDate : undefined;

    const CATEGORIES = [
      'Education',
      'Healthcare',
      'Child Welfare',
      'Food Distribution',
      'Women Empowerment',
      'Community Development',
    ] as const;

    const normalizeCategory = (raw?: string | null): string | null => {
      if (!raw) return null;
      const lower = raw.toLowerCase();
      if (lower.includes('educat') || lower.includes('skill') || lower.includes('school')) return 'Education';
      if (lower.includes('health') || lower.includes('medical')) return 'Healthcare';
      if (lower.includes('child')) return 'Child Welfare';
      if (lower.includes('food') || lower.includes('nutrition') || lower.includes('ration')) return 'Food Distribution';
      if (lower.includes('women') || lower.includes('self-reliance')) return 'Women Empowerment';
      if (lower.includes('community') || lower.includes('disaster') || lower.includes('welfare')) return 'Community Development';
      const exact = CATEGORIES.find((c) => c.toLowerCase() === lower);
      return exact || null;
    };

    const resolveCategory = (d: any): string => {
      const explicit = normalizeCategory(d.category);
      if (explicit) return explicit;
      if (d.campaign_id) {
        const cmp = campaigns.find((c) => c.id === d.campaign_id);
        const cmpCat = normalizeCategory(cmp?.category);
        if (cmpCat) return cmpCat;
      }
      if (d.program_id) {
        if (d.program_id === 'p1111111-1111-1111-1111-111111111111') return 'Healthcare';
        if (d.program_id === 'p2222222-2222-2222-2222-222222222222') return 'Education';
        if (d.program_id === 'p3333333-3333-3333-3333-333333333333') return 'Women Empowerment';
        if (d.program_id === 'p4444444-4444-4444-4444-444444444444') return 'Community Development';
        const prog = (state.programs || []).find((p) => p.id === d.program_id);
        const progCat = normalizeCategory(prog?.title);
        if (progCat) return progCat;
      }
      return 'Community Development';
    };

    // Validated succeeded live/manual donations (excludes Razorpay test transactions)
    const allValidSucceeded = (state.donations || []).filter(
      (d) => !d.is_deleted && d.payment_mode !== 'test' && d.status === 'succeeded'
    );
    const testDonationsCount = (state.donations || []).filter(
      (d) => !d.is_deleted && d.payment_mode === 'test'
    ).length;

    // Enrich each campaign with live raised amount & donor count
    const isSingleCampaignSelected = Boolean(requestedCampaignId && requestedCampaignId !== 'all');
    const selectedCampaign = isSingleCampaignSelected
      ? campaigns.find((c) => c.id === requestedCampaignId) || campaigns[0] || null
      : campaigns.find((c) => c.status === 'active' && c.is_featured) ||
        campaigns.find((c) => c.status === 'active') ||
        campaigns[0] ||
        null;

    const getCampaignDonations = (cmpId: string, isPrimaryDefault: boolean) =>
      allValidSucceeded.filter((d) => d.campaign_id === cmpId || (!d.campaign_id && isPrimaryDefault));

    const featuredDefaultId = (campaigns.find((c) => c.is_featured) || campaigns[0])?.id;

    const enrichedCampaigns = campaigns.map((c) => {
      const cmpDonations = getCampaignDonations(c.id, c.id === featuredDefaultId);
      const raised = cmpDonations.reduce((s, d) => s + (d.amount || 0), 0);
      const donors = new Set(cmpDonations.map((d) => (d.is_anonymous ? `anon:${d.id}` : (d.donor_email || d.id).toLowerCase()))).size;
      const pct = c.target_amount > 0 ? Math.min(1000, (raised / c.target_amount) * 100) : 0;
      return {
        ...c,
        raised_amount: raised,
        donor_count: donors,
        progress_percent: Number(pct.toFixed(1)),
      };
    });

    const scopedDonations =
      isSingleCampaignSelected && selectedCampaign
        ? getCampaignDonations(selectedCampaign.id, selectedCampaign.id === featuredDefaultId)
        : allValidSucceeded;

    const totalRaised = scopedDonations.reduce((s, d) => s + (d.amount || 0), 0);
    const targetAmount =
      isSingleCampaignSelected && selectedCampaign
        ? selectedCampaign.target_amount
        : campaigns.reduce((s, c) => s + (c.target_amount || 0), 0) || (selectedCampaign?.target_amount || 500000);

    const percentageAchieved = targetAmount > 0 ? Number(((totalRaised / targetAmount) * 100).toFixed(1)) : 0;
    const totalDonationsCount = scopedDonations.length;
    const averageDonation = totalDonationsCount > 0 ? Math.round(totalRaised / totalDonationsCount) : 0;

    // Distinct donor identity respecting anonymity
    const donorKey = (d: any) =>
      d.is_anonymous || !d.donor_email ? `anon:${d.id}` : d.donor_email.toLowerCase().trim();
    const totalDonors = new Set(scopedDonations.map(donorKey)).size;

    // Today & weekly metrics
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const todayDonations = scopedDonations.filter((d) => new Date(d.created_at) >= startOfToday);
    const donationsTodayAmount = todayDonations.reduce((s, d) => s + (d.amount || 0), 0);
    const donationsTodayCount = todayDonations.length;
    const todayDonorsCount = new Set(todayDonations.map(donorKey)).size;

    const last7Amount = scopedDonations
      .filter((d) => new Date(d.created_at) >= sevenDaysAgo)
      .reduce((s, d) => s + (d.amount || 0), 0);
    const prev7Amount = scopedDonations
      .filter((d) => {
        const dt = new Date(d.created_at);
        return dt >= fourteenDaysAgo && dt < sevenDaysAgo;
      })
      .reduce((s, d) => s + (d.amount || 0), 0);

    const growthVsLastWeekPct: number | null =
      prev7Amount > 0
        ? Number((((last7Amount - prev7Amount) / prev7Amount) * 100).toFixed(1))
        : last7Amount > 0
          ? 100
          : 0;

    const largestRecord = scopedDonations.reduce<any | null>(
      (max, d) => (!max || d.amount > max.amount ? d : max),
      null
    );
    const largestDonation = largestRecord
      ? {
          id: largestRecord.id,
          amount: largestRecord.amount,
          donorName: largestRecord.is_anonymous ? 'Anonymous Donor' : largestRecord.donor_name || 'Supporter',
          createdAt: largestRecord.created_at,
        }
      : null;

    // Returning vs New Donors
    const donorCountsMap = new Map<string, number>();
    scopedDonations.forEach((d) => {
      if (!d.is_anonymous && d.donor_email) {
        const k = d.donor_email.toLowerCase().trim();
        donorCountsMap.set(k, (donorCountsMap.get(k) || 0) + 1);
      } else {
        donorCountsMap.set(`anon:${d.id}`, 1);
      }
    });
    let returningDonorsCount = 0;
    let newDonorsCount = 0;
    donorCountsMap.forEach((cnt) => {
      if (cnt > 1) returningDonorsCount += 1;
      else newDonorsCount += 1;
    });
    const knownDonorTotal = returningDonorsCount + newDonorsCount;
    const returningDonorsPct = knownDonorTotal > 0 ? Math.round((returningDonorsCount / knownDonorTotal) * 100) : 0;
    const newDonorsPct = knownDonorTotal > 0 ? Math.round((newDonorsCount / knownDonorTotal) * 100) : 0;

    // Cause allocation across all 6 categories
    const categoryTotals: Record<string, { amount: number; count: number }> = {};
    CATEGORIES.forEach((c) => {
      categoryTotals[c] = { amount: 0, count: 0 };
    });
    scopedDonations.forEach((d) => {
      const cat = resolveCategory(d);
      if (!categoryTotals[cat]) categoryTotals[cat] = { amount: 0, count: 0 };
      categoryTotals[cat].amount += d.amount || 0;
      categoryTotals[cat].count += 1;
    });
    const causeAllocation = CATEGORIES.map((cat) => {
      const stats = categoryTotals[cat];
      const pct = totalRaised > 0 ? Number(((stats.amount / totalRaised) * 100).toFixed(1)) : 0;
      return {
        category: cat,
        amount: stats.amount,
        count: stats.count,
        percentage: pct,
      };
    });

    // Analytics trend series (respects startDate/endDate & daily/weekly/monthly view)
    let trendDonations = [...scopedDonations];
    if (startDateParam) {
      const sMs = new Date(startDateParam).getTime();
      if (!Number.isNaN(sMs)) trendDonations = trendDonations.filter((d) => new Date(d.created_at).getTime() >= sMs);
    }
    if (endDateParam) {
      const eObj = new Date(endDateParam);
      if (!Number.isNaN(eObj.getTime())) {
        if (endDateParam.length === 10) eObj.setHours(23, 59, 59, 999);
        trendDonations = trendDonations.filter((d) => new Date(d.created_at).getTime() <= eObj.getTime());
      }
    }

    const trendSeries: { label: string; dateKey: string; amount: number; count: number }[] = [];
    if (range === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const label = dt.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
        trendSeries.push({ label, dateKey: key, amount: 0, count: 0 });
      }
      trendDonations.forEach((d) => {
        const dt = new Date(d.created_at);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const bucket = trendSeries.find((b) => b.dateKey === key);
        if (bucket) {
          bucket.amount += d.amount || 0;
          bucket.count += 1;
        }
      });
    } else if (range === 'weekly') {
      for (let i = 7; i >= 0; i--) {
        const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7);
        const weekStart = new Date(weekEnd.getTime() - 6 * 24 * 60 * 60 * 1000);
        const key = `${weekStart.toISOString().split('T')[0]}_${weekEnd.toISOString().split('T')[0]}`;
        const label = `${weekStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
        const bucketDonations = trendDonations.filter((d) => {
          const t = new Date(d.created_at).getTime();
          const eEnd = new Date(weekEnd);
          eEnd.setHours(23, 59, 59, 999);
          return t >= weekStart.getTime() && t <= eEnd.getTime();
        });
        trendSeries.push({
          label,
          dateKey: key,
          amount: bucketDonations.reduce((s, d) => s + (d.amount || 0), 0),
          count: bucketDonations.length,
        });
      }
    } else {
      // daily: either custom window or last 14 days
      const endRef = endDateParam ? new Date(endDateParam) : now;
      const startRef = startDateParam ? new Date(startDateParam) : new Date(endRef.getTime() - 13 * 24 * 60 * 60 * 1000);
      const diffDays = Math.min(60, Math.max(1, Math.round((endRef.getTime() - startRef.getTime()) / (24 * 60 * 60 * 1000))));
      for (let i = diffDays; i >= 0; i--) {
        const dt = new Date(endRef.getFullYear(), endRef.getMonth(), endRef.getDate() - i);
        const key = dt.toISOString().split('T')[0];
        const label = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        trendSeries.push({ label, dateKey: key, amount: 0, count: 0 });
      }
      trendDonations.forEach((d) => {
        const key = new Date(d.created_at).toISOString().split('T')[0];
        const bucket = trendSeries.find((b) => b.dateKey === key);
        if (bucket) {
          bucket.amount += d.amount || 0;
          bucket.count += 1;
        }
      });
    }

    // Live Activity Feed (most recent 10 non-deleted donations excluding test-only noise unless none exist; wait: show real live donations + recent statuses cleanly, respecting anonymity)
    const activitySource = [...scopedDonations].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const liveActivity = activitySource.slice(0, 10).map((d) => {
      const cmp = d.campaign_id ? campaigns.find((c) => c.id === d.campaign_id) : selectedCampaign;
      return {
        id: d.id,
        donorName: d.is_anonymous ? 'Anonymous Donor' : d.donor_name || 'Supporter',
        isAnonymous: Boolean(d.is_anonymous),
        amount: d.amount,
        currency: d.currency || 'INR',
        campaignTitle: cmp?.title || 'SCNSWF General Relief',
        category: resolveCategory(d),
        status: d.status,
        method: d.method || 'Online',
        createdAt: d.created_at,
      };
    });

    // Top Donors (grouped by non-anonymous email or individual anonymous record, respecting privacy)
    const donorLeaderboard = new Map<
      string,
      { name: string; isAnonymous: boolean; donationCount: number; totalAmount: number }
    >();
    scopedDonations.forEach((d) => {
      const isAnon = Boolean(d.is_anonymous);
      const key = isAnon || !d.donor_email ? `anon:${d.id}` : d.donor_email.toLowerCase().trim();
      const displayName = isAnon ? 'Anonymous Donor' : d.donor_name || 'Supporter';
      const existing = donorLeaderboard.get(key);
      if (existing) {
        existing.donationCount += 1;
        existing.totalAmount += d.amount || 0;
      } else {
        donorLeaderboard.set(key, {
          name: displayName,
          isAnonymous: isAnon,
          donationCount: 1,
          totalAmount: d.amount || 0,
        });
      }
    });

    const topDonors = Array.from(donorLeaderboard.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 5)
      .map((entry, idx) => ({
        rank: idx + 1,
        ...entry,
      }));

    // Campaign Milestones
    const milestoneSteps = [
      { key: 'init', label: 'Initial fundraising target', targetPct: 0 },
      { key: '25', label: '25% achieved', targetPct: 25 },
      { key: '50', label: '50% achieved', targetPct: 50 },
      { key: '75', label: '75% achieved', targetPct: 75 },
      { key: '100', label: '100% achieved', targetPct: 100 },
    ];
    let ongoingAssigned = false;
    const milestones = milestoneSteps.map((step) => {
      const thresholdAmount = Math.round((targetAmount * step.targetPct) / 100);
      let stateLabel: 'completed' | 'ongoing' | 'upcoming' = 'upcoming';
      if (step.key === 'init') {
        stateLabel = targetAmount > 0 ? 'completed' : 'ongoing';
      } else if (percentageAchieved >= step.targetPct) {
        stateLabel = 'completed';
      } else if (!ongoingAssigned) {
        stateLabel = 'ongoing';
        ongoingAssigned = true;
      }
      return {
        ...step,
        thresholdAmount,
        state: stateLabel,
      };
    });

    const activeCampaignDto = selectedCampaign
      ? enrichedCampaigns.find((c) => c.id === selectedCampaign.id) || enrichedCampaigns[0]
      : null;

    sendSuccess(res, {
      campaigns: enrichedCampaigns,
      activeCampaign: activeCampaignDto,
      scope: isSingleCampaignSelected ? 'campaign' : 'all',
      testDonationsCount,
      overview: {
        totalRaised,
        targetAmount,
        percentageAchieved,
        totalDonors,
        totalDonationsCount,
        averageDonation,
        donationsTodayAmount,
        donationsTodayCount,
        todayDonorsCount,
        growthVsLastWeekPct,
        largestDonation,
      },
      donorRetention: {
        returningDonorsPct,
        newDonorsPct,
        returningDonorsCount,
        newDonorsCount,
        goalReachedPct: Math.min(100, Math.round(percentageAchieved)),
      },
      causeAllocation,
      trendSeries,
      liveActivity,
      recentDonations: liveActivity.slice(0, 6),
      topDonors,
      milestones,
    });
  },

  listCampaigns: async (_req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const campaigns = campaignsRepo.findAll();
    const validDonations = (state.donations || []).filter(
      (d) => !d.is_deleted && d.payment_mode !== 'test' && d.status === 'succeeded'
    );
    const featuredDefaultId = (campaigns.find((c) => c.is_featured) || campaigns[0])?.id;

    const enriched = campaigns.map((c) => {
      const cmpDonations = validDonations.filter(
        (d) => d.campaign_id === c.id || (!d.campaign_id && c.id === featuredDefaultId)
      );
      const raised = cmpDonations.reduce((s, d) => s + (d.amount || 0), 0);
      const donors = new Set(cmpDonations.map((d) => (d.is_anonymous ? `anon:${d.id}` : (d.donor_email || d.id).toLowerCase()))).size;
      const pct = c.target_amount > 0 ? Number(((raised / c.target_amount) * 100).toFixed(1)) : 0;
      return {
        ...c,
        raised_amount: raised,
        donor_count: donors,
        progress_percent: pct,
      };
    });

    sendSuccess(res, enriched);
  },

  createCampaign: async (req: Request, res: Response): Promise<void> => {
    const created = campaignsRepo.create(req.body);
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'campaign.create',
      entity_type: 'Campaign',
      entity_id: created.id,
      details: { title: created.title, target_amount: created.target_amount, category: created.category },
    });
    sendSuccess(res, created, 201);
  },

  updateCampaign: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const updated = campaignsRepo.update(id, req.body);
    if (!updated) {
      sendError(res, 404, 'not_found', 'Campaign not found.');
      return;
    }
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: 'campaign.update',
      entity_type: 'Campaign',
      entity_id: id,
      details: req.body,
    });
    sendSuccess(res, updated);
  },

  toggleCampaignStatus: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const updated = campaignsRepo.togglePause(id);
    if (!updated) {
      sendError(res, 404, 'not_found', 'Campaign not found.');
      return;
    }
    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: updated.status === 'paused' ? 'campaign.pause' : 'campaign.resume',
      entity_type: 'Campaign',
      entity_id: id,
      details: { status: updated.status },
    });
    sendSuccess(res, updated);
  },

  // ==========================================
  // 5. WEBSITE CONTENT MANAGEMENT
  // ==========================================
  listContent: async (req: Request, res: Response): Promise<void> => {
    const { type } = req.params;
    const state = dbStore.getState();

    switch (type) {
      case 'programs':
        sendSuccess(res, (state.programs || []).map(programDetails));
        break;
      case 'events':
        sendSuccess(res, state.events || []);
        break;
      case 'gallery':
        sendSuccess(res, state.galleryAlbums || []);
        break;
      case 'news':
      case 'stories':
        sendSuccess(res, state.impactStories || []);
        break;
      default:
        sendError(res, 400, 'invalid_type', `Unsupported content type: ${type}`);
    }
  },

  createContent: async (req: Request, res: Response): Promise<void> => {
    const { type } = req.params;
    let created: any = null;

    if (type === 'events') {
      created = eventsRepo.create(req.body);
    } else if (type === 'gallery') {
      created = galleryRepo.createAlbum(req.body);
    } else if (type === 'stories' || type === 'news') {
      created = impactRepo.createStory(req.body);
    } else {
      sendError(res, 400, 'invalid_type', `Unsupported content type: ${type}`);
      return;
    }

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `content.create_${type}`,
      entity_type: type,
      entity_id: created.id,
      details: { title: created.title },
    });

    sendSuccess(res, created, 201);
  },

  deleteContent: async (req: Request, res: Response): Promise<void> => {
    const { type, id } = req.params;

    if (type === 'programs') {
      programsRepo.delete(id);
    } else {
      // In-place delete for other types
      dbStore.update((state) => {
        if (type === 'events') {
          state.events = (state.events || []).filter((e) => e.id !== id);
        } else if (type === 'gallery') {
          state.galleryAlbums = (state.galleryAlbums || []).filter((a) => a.id !== id);
        } else if (type === 'stories' || type === 'news') {
          state.impactStories = (state.impactStories || []).filter((s) => s.id !== id);
        }
      });
    }

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `content.delete_${type}`,
      entity_type: type,
      entity_id: id,
      details: { type, id },
    });

    sendSuccess(res, { message: `${type} item deleted successfully.` });
  },

  // ==========================================
  // 6. AUDIT LOG (Superadmin Only)
  // ==========================================
  listAudit: async (req: Request, res: Response): Promise<void> => {
    const { actorId, action, entityType, page, pageSize } = req.query;
    const parsedPage = parseInt(page as string, 10) || 1;
    const parsedPageSize = parseInt(pageSize as string, 10) || 25;

    const result = auditRepo.findAllFiltered({
      actorId: actorId as string,
      action: action as string,
      entityType: entityType as string,
      page: parsedPage,
      pageSize: parsedPageSize,
    });

    sendPaginated(res, result.data, result.meta);
  },

  getAudit: async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const entry = auditRepo.findById(id);
    if (!entry) {
      sendError(res, 404, 'not_found', 'Audit entry not found.');
      return;
    }
    sendSuccess(res, entry);
  },

  // ==========================================
  // 7. SETTINGS & STAFF MANAGEMENT
  // ==========================================
  getSettings: async (req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const staff = (state.users || []).filter(
      (u) => u.isStaff || u.systemRole === 'staff' || u.systemRole === 'superadmin' || u.role === 'super_admin'
    );

    sendSuccess(res, {
      siteName: 'Suresh Chandra Nayak Social Welfare Foundation',
      contactEmail: 'contact@scnswf.org',
      contactPhone: '+91 94370 00000',
      staffCount: staff.length,
      staff,
    });
  },

  listStaff: async (req: Request, res: Response): Promise<void> => {
    const state = dbStore.getState();
    const staff = (state.users || []).filter(
      (u) => u.isStaff || u.systemRole === 'staff' || u.systemRole === 'superadmin' || u.role === 'super_admin'
    );
    sendSuccess(res, staff);
  },

  globalSearch: async (req: Request, res: Response): Promise<void> => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      sendSuccess(res, { users: [], applications: [], donations: [], content: [] });
      return;
    }

    const state = dbStore.getState();

    const users = (state.users || [])
      .filter((u) => {
        const fullName = `${u.firstName || ''} ${u.lastName || ''} ${u.name || ''}`.toLowerCase();
        return fullName.includes(q) || u.email.toLowerCase().includes(q) || (u.phone && u.phone.includes(q));
      })
      .slice(0, 5)
      .map((u) => ({
        id: u.id,
        title: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email,
        subtitle: `${u.email} • ${u.systemRole || u.role}`,
        path: '/admin/users',
      }));

    const appsRes = applicationsRepo.findAllUnified({ q, pageSize: 5 });
    const applications = appsRes.data.map((a: any) => ({
      id: a.id,
      title: a.applicantName,
      subtitle: `${a.email} • ${a.type} (${a.status})`,
      path: '/admin/applications',
    }));

    const donations = (state.donations || [])
      .filter(
        (d) =>
          !d.is_deleted &&
          ((d.donor_name && d.donor_name.toLowerCase().includes(q)) ||
            (d.donor_email && d.donor_email.toLowerCase().includes(q)) ||
            (d.receipt_number && d.receipt_number.toLowerCase().includes(q)))
      )
      .slice(0, 5)
      .map((d) => ({
        id: d.id,
        title: d.donor_name || 'Anonymous Supporter',
        subtitle: `₹${Number(d.amount).toLocaleString('en-IN')} • ${d.receipt_number || d.status}`,
        path: '/admin/donations',
      }));

    const content = [
      ...(state.programs || []).map((p) => ({ id: p.id, title: p.title, subtitle: 'Program', path: '/admin/content' })),
      ...(state.events || []).map((e) => ({ id: e.id, title: e.title, subtitle: 'Event', path: '/admin/content' })),
      ...(state.impactStories || []).map((s) => ({ id: s.id, title: s.title, subtitle: 'Impact Story', path: '/admin/content' })),
    ]
      .filter((c) => c.title.toLowerCase().includes(q))
      .slice(0, 5);

    sendSuccess(res, { users, applications, donations, content });
  },

  // ==========================================
  // 8. CSV EXPORT
  // ==========================================
  exportCsv: async (req: Request, res: Response): Promise<void> => {
    const { entity } = req.params;
    const state = dbStore.getState();
    const today = new Date().toISOString().split('T')[0];

    // CSV injection sanitizer
    const sanitizeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      let str = String(val).replace(/"/g, '""');
      if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
        str = `'${str}`;
      }
      return `"${str}"`;
    };

    let filename = `scnswf-${entity}-${today}.csv`;
    let headers: string[] = [];
    let rows: any[][] = [];

    if (entity === 'users') {
      headers = ['ID', 'Name', 'Email', 'Phone', 'Registration Role', 'System Role', 'Status', 'Verified', 'Created At'];
      const users = state.users || [];
      rows = users.map((u) => [
        u.id,
        `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || 'User',
        u.email,
        u.phone || '',
        u.registrationRole || u.role,
        u.systemRole || (u.role === 'super_admin' ? 'superadmin' : u.isStaff ? 'staff' : 'user'),
        u.status || (u.isActive ? 'active' : 'suspended'),
        u.emailVerified ? 'Yes' : 'No',
        u.createdAt,
      ]);
    } else if (entity === 'applications') {
      headers = ['ID', 'Type', 'Applicant Name', 'Email', 'Phone', 'Status', 'Reviewer', 'Submitted At'];
      const idsParam = req.query.ids ? String(req.query.ids).split(',').filter(Boolean) : null;
      let apps = applicationsRepo.findAllUnified({
        type: req.query.type as string,
        status: req.query.status as string,
        q: req.query.q as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        pageSize: 50000,
      }).data;
      if (idsParam && idsParam.length > 0) {
        const idSet = new Set(idsParam);
        apps = apps.filter((a: any) => idSet.has(a.id));
      }
      rows = apps.map((a: any) => [
        a.id,
        a.type,
        a.applicantName,
        a.email,
        a.phone || '',
        a.status,
        a.reviewerName || a.reviewerId || 'Unassigned',
        a.submittedAt,
      ]);
    } else if (entity === 'donations') {
      headers = ['ID', 'Receipt Number', 'Donor Name', 'Donor Email', 'Donor Phone', 'Amount (INR)', 'Currency', 'Category', 'Campaign ID', 'Method', 'Status', 'Created At'];
      const filteredDonations = donationsRepo.findAllFiltered({
        status: req.query.status as string,
        campaignId: req.query.campaignId as string,
        category: req.query.category as string,
        q: req.query.q as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        page: 1,
        pageSize: 50000,
      }).data;
      rows = filteredDonations.map((d: any) => [
        d.id,
        d.receipt_number || '',
        d.is_anonymous ? 'Anonymous Donor' : d.donor_name || 'Supporter',
        d.is_anonymous ? 'Protected (Anonymous)' : d.donor_email || '',
        d.is_anonymous ? '' : d.donor_phone || '',
        d.amount,
        d.currency,
        d.category || 'General Welfare',
        d.campaign_id || '',
        d.method || 'online',
        d.status,
        d.created_at,
      ]);
    } else {
      sendError(res, 400, 'invalid_entity', `Export entity '${entity}' is not supported.`);
      return;
    }

    const csvContent = [
      headers.map(sanitizeCsv).join(','),
      ...rows.map((row) => row.map(sanitizeCsv).join(',')),
    ].join('\r\n');

    auditRepo.log({
      actor_user_id: req.user?.userId || 'admin',
      actor_email: req.user?.email || env.DEFAULT_ADMIN_EMAIL,
      action: `export.csv_${entity}`,
      entity_type: entity,
      entity_id: 'export',
      details: { rowCount: rows.length, filename },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
  },
};
