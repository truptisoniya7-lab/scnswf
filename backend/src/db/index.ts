import crypto from 'crypto';
import { dbStore } from './store';
import {
  Program,
  ProgramService,
  ImpactMetric,
  ImpactStory,
  GalleryAlbum,
  GalleryImage,
  Event,
  Partner,
  TeamMember,
  VolunteerApplication,
  InternshipApplication,
  PartnershipRequest,
  ContactMessage,
  Donation,
  Campaign,
  DonationTransaction,
  AnnualReport,
  DocumentItem,
  NewsletterSubscriber,
  User,
  AdminProfile,
  AuditLog,
  PaginatedMeta,
} from '../types';

export const paginate = <T>(
  items: T[],
  page = 1,
  pageSize = 20,
  baseUrl = ''
): { data: T[]; meta: PaginatedMeta } => {
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, Math.min(100, pageSize));
  const total = items.length;
  const startIndex = (safePage - 1) * safePageSize;
  const data = items.slice(startIndex, startIndex + safePageSize);

  const totalPages = Math.ceil(total / safePageSize);
  const next = safePage < totalPages ? `${baseUrl}?page=${safePage + 1}&page_size=${safePageSize}` : null;
  const previous = safePage > 1 ? `${baseUrl}?page=${safePage - 1}&page_size=${safePageSize}` : null;

  return {
    data,
    meta: {
      count: total,
      next,
      previous,
      page_size: safePageSize,
    },
  };
};

export const programsRepo = {
  findAll: (options?: { status?: string; search?: string; page?: number; pageSize?: number }) => {
    let items = dbStore.getState().programs;
    if (options?.status) {
      items = items.filter((p) => p.status === options.status);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => a.display_order - b.display_order);
    return paginate(items, options?.page, options?.pageSize, '/api/v1/programs/');
  },

  findBySlug: (slug: string) => {
    return dbStore.getState().programs.find((p) => p.slug === slug) || null;
  },

  findById: (id: string) => {
    return dbStore.getState().programs.find((p) => p.id === id) || null;
  },

  create: (data: Omit<Program, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: Program = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => {
      state.programs.push(newItem);
    });
    dbStore.syncDocument('programs', newItem.id, newItem);
    return newItem;
  },

  update: (id: string, data: Partial<Program>) => {
    let updated: Program | null = null;
    dbStore.update((state) => {
      const idx = state.programs.findIndex((p) => p.id === id);
      if (idx !== -1) {
        state.programs[idx] = {
          ...state.programs[idx],
          ...data,
          updated_at: new Date().toISOString(),
        };
        updated = state.programs[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('programs', (updated as Program).id, updated);
    }
    return updated;
  },

  delete: (id: string) => {
    let deleted = false;
    dbStore.update((state) => {
      const idx = state.programs.findIndex((p) => p.id === id);
      if (idx !== -1) {
        state.programs.splice(idx, 1);
        // Also remove services belonging to this program
        state.programServices = state.programServices.filter((s) => s.program_id !== id);
        deleted = true;
      }
    });
    if (deleted) {
      dbStore.deleteDocument('programs', id);
    }
    return deleted;
  },

  findServicesByProgramId: (programId: string) => {
    return dbStore
      .getState()
      .programServices.filter((s) => s.program_id === programId)
      .sort((a, b) => a.display_order - b.display_order);
  },

  createService: (data: Omit<ProgramService, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: ProgramService = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => {
      state.programServices.push(newItem);
    });
    dbStore.syncDocument('programServices', newItem.id, newItem);
    return newItem;
  },
};

export const impactRepo = {
  findMetrics: (options?: { program_id?: string | null }) => {
    let items = dbStore.getState().impactMetrics;
    if (options?.program_id !== undefined) {
      items = items.filter((m) => m.program_id === options.program_id);
    }
    return items;
  },

  findStories: (options?: { status?: string; search?: string; page?: number; pageSize?: number }) => {
    let items = dbStore.getState().impactStories;
    if (options?.status) {
      items = items.filter((s) => s.status === options.status);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      items = items.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          s.body.toLowerCase().includes(q)
      );
    }
    items.sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    );
    return paginate(items, options?.page, options?.pageSize, '/api/v1/impact/stories/');
  },

  findStoryBySlug: (slug: string) => {
    return dbStore.getState().impactStories.find((s) => s.slug === slug) || null;
  },

  createMetric: (data: Omit<ImpactMetric, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: ImpactMetric = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.impactMetrics.push(newItem));
    dbStore.syncDocument('impactMetrics', newItem.id, newItem);
    return newItem;
  },

  createStory: (data: Omit<ImpactStory, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: ImpactStory = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.impactStories.push(newItem));
    dbStore.syncDocument('impactStories', newItem.id, newItem);
    return newItem;
  },
};

export const galleryRepo = {
  findAlbums: (options?: { status?: string; page?: number; pageSize?: number }) => {
    let items = dbStore.getState().galleryAlbums;
    if (options?.status) {
      items = items.filter((a) => a.status === options.status);
    }
    items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return paginate(items, options?.page, options?.pageSize, '/api/v1/gallery/albums/');
  },

  findAlbumById: (id: string) => {
    return dbStore.getState().galleryAlbums.find((a) => a.id === id) || null;
  },

  findImagesByAlbumId: (albumId: string) => {
    return dbStore
      .getState()
      .galleryImages.filter((img) => img.album_id === albumId)
      .sort((a, b) => a.display_order - b.display_order);
  },

  createAlbum: (data: Omit<GalleryAlbum, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: GalleryAlbum = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.galleryAlbums.push(newItem));
    dbStore.syncDocument('galleryAlbums', newItem.id, newItem);
    return newItem;
  },

  createImage: (data: Omit<GalleryImage, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: GalleryImage = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.galleryImages.push(newItem));
    dbStore.syncDocument('galleryImages', newItem.id, newItem);
    return newItem;
  },
};

export const eventsRepo = {
  findAll: (options?: { status?: string; search?: string; page?: number; pageSize?: number }) => {
    let items = dbStore.getState().events;
    if (options?.status) {
      items = items.filter((e) => e.status === options.status);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      items = items.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      );
    }
    items.sort(
      (a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime()
    );
    return paginate(items, options?.page, options?.pageSize, '/api/v1/events/');
  },

  findBySlug: (slug: string) => {
    return dbStore.getState().events.find((e) => e.slug === slug) || null;
  },

  create: (data: Omit<Event, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: Event = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.events.push(newItem));
    dbStore.syncDocument('events', newItem.id, newItem);
    return newItem;
  },
};

export const partnersRepo = {
  findAll: (options?: { status?: string }) => {
    let items = dbStore.getState().partners;
    if (options?.status) {
      items = items.filter((p) => p.status === options.status);
    }
    items.sort((a, b) => a.display_order - b.display_order);
    return items;
  },

  create: (data: Omit<Partner, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: Partner = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.partners.push(newItem));
    dbStore.syncDocument('partners', newItem.id, newItem);
    return newItem;
  },
};

export const teamRepo = {
  findAll: (options?: { status?: string; category?: string }) => {
    let items = dbStore.getState().teamMembers;
    if (options?.status) {
      items = items.filter((m) => m.status === options.status);
    }
    if (options?.category) {
      items = items.filter((m) => m.category === options.category);
    }
    items.sort((a, b) => a.display_order - b.display_order);
    return items;
  },

  create: (data: Omit<TeamMember, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: TeamMember = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.teamMembers.push(newItem));
    dbStore.syncDocument('teamMembers', newItem.id, newItem);
    return newItem;
  },
};

export const applicationsRepo = {
  findActiveDuplicate: (email: string, type: 'volunteer' | 'internship') => {
    const normalized = email.toLowerCase().trim();
    const state = dbStore.getState();
    const list = type === 'volunteer' ? state.volunteerApplications : state.internshipApplications;
    return (list || []).find(
      (a) =>
        !a.is_deleted &&
        a.email.toLowerCase().trim() === normalized &&
        a.status !== 'rejected'
    ) || null;
  },

  createVolunteer: (data: Omit<VolunteerApplication, 'id' | 'status' | 'is_deleted' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newItem: VolunteerApplication & { status_history?: any[] } = {
      ...data,
      id: crypto.randomUUID(),
      status: 'new',
      is_deleted: false,
      status_history: [
        {
          status: 'pending',
          changedBy: data.email,
          reason: 'Application submitted',
          at: now,
        },
      ],
      created_at: now,
      updated_at: now,
    };
    dbStore.update((state) => state.volunteerApplications.push(newItem));
    dbStore.syncDocument('volunteerApplications', newItem.id, newItem);
    return newItem;
  },

  findAllVolunteer: () => {
    return dbStore.getState().volunteerApplications.filter((a) => !a.is_deleted);
  },

  updateVolunteerStatus: (id: string, status: VolunteerApplication['status']) => {
    let updated: VolunteerApplication | null = null;
    dbStore.update((state) => {
      const idx = state.volunteerApplications.findIndex((a) => a.id === id);
      if (idx !== -1) {
        state.volunteerApplications[idx].status = status;
        state.volunteerApplications[idx].updated_at = new Date().toISOString();
        updated = state.volunteerApplications[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('volunteerApplications', (updated as VolunteerApplication).id, updated);
    }
    return updated;
  },

  createInternship: (data: Omit<InternshipApplication, 'id' | 'status' | 'is_deleted' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newItem: InternshipApplication & { status_history?: any[] } = {
      ...data,
      id: crypto.randomUUID(),
      status: 'new',
      is_deleted: false,
      status_history: [
        {
          status: 'pending',
          changedBy: data.email,
          reason: 'Application submitted',
          at: now,
        },
      ],
      created_at: now,
      updated_at: now,
    };
    dbStore.update((state) => state.internshipApplications.push(newItem));
    dbStore.syncDocument('internshipApplications', newItem.id, newItem);
    return newItem;
  },

  findAllInternship: () => {
    return dbStore.getState().internshipApplications.filter((a) => !a.is_deleted);
  },

  createPartnership: (data: Omit<PartnershipRequest, 'id' | 'status' | 'is_deleted' | 'created_at' | 'updated_at'>) => {
    const newItem: PartnershipRequest = {
      ...data,
      id: crypto.randomUUID(),
      status: 'new',
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.partnershipRequests.push(newItem));
    dbStore.syncDocument('partnershipRequests', newItem.id, newItem);
    return newItem;
  },

  findAllPartnership: () => {
    return dbStore.getState().partnershipRequests.filter((a) => !a.is_deleted);
  },

  findAllUnified: (options?: {
    applicationId?: string;
    type?: string;
    status?: string;
    q?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  }) => {
    const state = dbStore.getState();
    const users = state.users || [];

    const resolveReviewer = (reviewerId?: string | null, explicitName?: string | null) => {
      if (!reviewerId) return { reviewerId: null, reviewerName: null };
      const match = users.find(
        (u) => u.id === reviewerId || u.email.toLowerCase() === reviewerId.toLowerCase()
      );
      if (match) {
        const name = `${match.firstName || ''} ${match.lastName || ''}`.trim() || match.name || match.email;
        return { reviewerId: match.email, reviewerName: name };
      }
      return { reviewerId, reviewerName: explicitName || reviewerId };
    };

    const normalizeStatus = (raw: string) =>
      raw === 'accepted' ? 'approved' : raw === 'new' ? 'pending' : raw === 'in_review' ? 'under_review' : raw;

    const volAll = (state.volunteerApplications || []).filter((a) => !a.is_deleted).map((a) => {
      const rev = resolveReviewer((a as any).reviewer_id, (a as any).reviewer_name);
      return {
        id: a.id,
        type: 'volunteer' as const,
        applicantName: a.name,
        email: a.email,
        phone: a.phone,
        status: normalizeStatus(a.status),
        submittedAt: a.created_at,
        startDate: (a as any).start_date || ((a as any).status === 'accepted' ? [...((a as any).status_history || [])].reverse().find((entry: any) => entry.status === 'approved')?.at?.slice(0, 10) : null),
        reviewerId: rev.reviewerId,
        reviewerName: rev.reviewerName,
        rejectionReason: (a as any).rejection_reason,
        notes: (a as any).notes || [],
        statusHistory: (a as any).status_history || [],
        details: {
          skills: a.skills,
          availability: a.availability,
          experience: a.experience,
          message: a.message,
          location: a.location,
        },
      };
    });

    const internAll = (state.internshipApplications || []).filter((a) => !a.is_deleted).map((a) => {
      const rev = resolveReviewer((a as any).reviewer_id, (a as any).reviewer_name);
      return {
        id: a.id,
        type: 'internship' as const,
        applicantName: a.name,
        email: a.email,
        phone: a.phone,
        status: normalizeStatus(a.status),
        submittedAt: a.created_at,
        startDate: (a as any).start_date || ((a as any).status === 'accepted' ? [...((a as any).status_history || [])].reverse().find((entry: any) => entry.status === 'approved')?.at?.slice(0, 10) : null),
        reviewerId: rev.reviewerId,
        reviewerName: rev.reviewerName,
        rejectionReason: (a as any).rejection_reason,
        notes: (a as any).notes || [],
        statusHistory: (a as any).status_history || [],
        details: {
          education: a.education,
          area_of_interest: a.area_of_interest,
          duration: a.duration,
          resume_url: a.resume_url,
          message: a.message,
        },
      };
    });

    const allCombined = [...volAll, ...internAll];

    // Duplicate detection by normalized email + type
    const emailTypeCounts: Record<string, number> = {};
    allCombined.forEach((item) => {
      const key = `${item.email.toLowerCase().trim()}:${item.type}`;
      emailTypeCounts[key] = (emailTypeCounts[key] || 0) + 1;
    });
    allCombined.forEach((item: any) => {
      const key = `${item.email.toLowerCase().trim()}:${item.type}`;
      item.duplicateCount = emailTypeCounts[key] || 1;
      item.isDuplicate = item.duplicateCount > 1;
    });

    // Global summary counts across all non-deleted applications
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const summary = {
      all: allCombined.length,
      volunteer: volAll.length,
      internship: internAll.length,
      pending: allCombined.filter((a) => a.status === 'pending').length,
      underReview: allCombined.filter((a) => a.status === 'under_review').length,
      approved: allCombined.filter((a) => a.status === 'approved').length,
      rejected: allCombined.filter((a) => a.status === 'rejected').length,
      thisWeek: allCombined.filter((a) => new Date(a.submittedAt).getTime() >= weekAgo).length,
    };

    let unified: any[] = allCombined;

    if (options?.applicationId) {
      unified = unified.filter((application) => application.id === options.applicationId);
    }

    if (options?.type && options.type !== 'all') {
      unified = unified.filter((a) => a.type === options.type);
    }

    if (options?.status) {
      unified = unified.filter((a) => a.status === options.status);
    }

    if (options?.startDate) {
      const startMs = new Date(options.startDate).getTime();
      if (!Number.isNaN(startMs)) {
        unified = unified.filter((a) => new Date(a.submittedAt).getTime() >= startMs);
      }
    }

    if (options?.endDate) {
      const endDateObj = new Date(options.endDate);
      if (!Number.isNaN(endDateObj.getTime())) {
        // Include entire end day if YYYY-MM-DD
        if (options.endDate.length === 10) {
          endDateObj.setHours(23, 59, 59, 999);
        }
        unified = unified.filter((a) => new Date(a.submittedAt).getTime() <= endDateObj.getTime());
      }
    }

    if (options?.q) {
      const q = options.q.toLowerCase().trim();
      unified = unified.filter(
        (a) =>
          a.applicantName.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          (a.phone && a.phone.includes(q)) ||
          (a.reviewerName && a.reviewerName.toLowerCase().includes(q))
      );
    }

    const sortBy = options?.sortBy || 'submittedAt';
    const sortDir = options?.sortDir === 'asc' ? 1 : -1;
    unified.sort((a, b) => {
      if (sortBy === 'applicantName') {
        return a.applicantName.localeCompare(b.applicantName) * sortDir;
      }
      if (sortBy === 'type') {
        return a.type.localeCompare(b.type) * sortDir;
      }
      if (sortBy === 'status') {
        return a.status.localeCompare(b.status) * sortDir;
      }
      if (sortBy === 'reviewer') {
        return (a.reviewerName || '').localeCompare(b.reviewerName || '') * sortDir;
      }
      return (new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()) * sortDir;
    });

    const paginated = paginate(unified, options?.page, options?.pageSize, '/api/v1/admin/applications');
    return {
      ...paginated,
      summary,
    };
  },

  findUnifiedById: (id: string) => {
    return applicationsRepo.findAllUnified({ applicationId: id, pageSize: 1 }).data[0] || null;
  },

  updateUnifiedStatus: (
    id: string,
    status: 'pending' | 'under_review' | 'approved' | 'rejected',
    changedBy: string,
    reason?: string,
    startDate?: string
  ) => {
    let updated: any = null;
    const historyEntry = {
      status,
      changedBy,
      reason,
      at: new Date().toISOString(),
    };

    dbStore.update((state) => {
      // Check volunteer
      const vIdx = (state.volunteerApplications || []).findIndex((a) => a.id === id);
      if (vIdx !== -1) {
        const item = state.volunteerApplications[vIdx] as any;
        item.status = status === 'approved' ? 'accepted' : status === 'pending' ? 'new' : status === 'under_review' ? 'in_review' : status;
        item.rejection_reason = reason || null;
        if (status === 'approved') item.start_date = startDate || new Date().toISOString().slice(0, 10);
        else if (status === 'rejected') item.start_date = null;
        item.reviewer_id = item.reviewer_id || changedBy;
        item.status_history = item.status_history || [];
        item.status_history.push(historyEntry);
        item.updated_at = new Date().toISOString();
        updated = item;
        return;
      }

      // Check internship
      const iIdx = (state.internshipApplications || []).findIndex((a) => a.id === id);
      if (iIdx !== -1) {
        const item = state.internshipApplications[iIdx] as any;
        item.status = status === 'approved' ? 'accepted' : status === 'pending' ? 'new' : status === 'under_review' ? 'in_review' : status;
        item.rejection_reason = reason || null;
        if (status === 'approved') item.start_date = startDate || new Date().toISOString().slice(0, 10);
        else if (status === 'rejected') item.start_date = null;
        item.reviewer_id = item.reviewer_id || changedBy;
        item.status_history = item.status_history || [];
        item.status_history.push(historyEntry);
        item.updated_at = new Date().toISOString();
        updated = item;
      }
    });

    if (updated) {
      const collection = updated.skills !== undefined ? 'volunteerApplications' : 'internshipApplications';
      dbStore.syncDocument(collection, id, updated);
    }
    return updated;
  },

  assignReviewer: (id: string, reviewerEmail: string, reviewerName: string | undefined, assignedBy: string) => {
    let updated: any = null;
    let collection = 'volunteerApplications';

    dbStore.update((state) => {
      const vIdx = (state.volunteerApplications || []).findIndex((a) => a.id === id);
      if (vIdx !== -1) {
        const item = state.volunteerApplications[vIdx] as any;
        item.reviewer_id = reviewerEmail;
        item.reviewer_name = reviewerName || reviewerEmail;
        item.status_history = item.status_history || [];
        item.status_history.push({
          status: item.status === 'accepted' ? 'approved' : item.status === 'new' ? 'pending' : item.status === 'in_review' ? 'under_review' : item.status,
          changedBy: assignedBy,
          reason: `Assigned reviewer: ${reviewerName || reviewerEmail}`,
          at: new Date().toISOString(),
        });
        item.updated_at = new Date().toISOString();
        updated = item;
        collection = 'volunteerApplications';
        return;
      }

      const iIdx = (state.internshipApplications || []).findIndex((a) => a.id === id);
      if (iIdx !== -1) {
        const item = state.internshipApplications[iIdx] as any;
        item.reviewer_id = reviewerEmail;
        item.reviewer_name = reviewerName || reviewerEmail;
        item.status_history = item.status_history || [];
        item.status_history.push({
          status: item.status === 'accepted' ? 'approved' : item.status === 'new' ? 'pending' : item.status === 'in_review' ? 'under_review' : item.status,
          changedBy: assignedBy,
          reason: `Assigned reviewer: ${reviewerName || reviewerEmail}`,
          at: new Date().toISOString(),
        });
        item.updated_at = new Date().toISOString();
        updated = item;
        collection = 'internshipApplications';
      }
    });

    if (updated) {
      dbStore.syncDocument(collection, id, updated);
    }
    return updated;
  },

  softDeleteUnified: (id: string) => {
    let deletedItem: any = null;
    let collection = 'volunteerApplications';

    dbStore.update((state) => {
      const vIdx = (state.volunteerApplications || []).findIndex((a) => a.id === id);
      if (vIdx !== -1) {
        state.volunteerApplications[vIdx].is_deleted = true;
        state.volunteerApplications[vIdx].updated_at = new Date().toISOString();
        deletedItem = state.volunteerApplications[vIdx];
        collection = 'volunteerApplications';
        return;
      }

      const iIdx = (state.internshipApplications || []).findIndex((a) => a.id === id);
      if (iIdx !== -1) {
        state.internshipApplications[iIdx].is_deleted = true;
        state.internshipApplications[iIdx].updated_at = new Date().toISOString();
        deletedItem = state.internshipApplications[iIdx];
        collection = 'internshipApplications';
      }
    });

    if (deletedItem) {
      dbStore.syncDocument(collection, id, deletedItem);
    }
    return Boolean(deletedItem);
  },

  addUnifiedNote: (id: string, authorId: string, authorName: string, text: string) => {
    let noteAdded: any = null;
    let updatedItem: any = null;
    let collection = 'volunteerApplications';
    const note = {
      id: crypto.randomUUID(),
      authorId,
      authorName,
      text,
      createdAt: new Date().toISOString(),
    };

    dbStore.update((state) => {
      const vIdx = (state.volunteerApplications || []).findIndex((a) => a.id === id);
      if (vIdx !== -1) {
        const item = state.volunteerApplications[vIdx] as any;
        item.notes = item.notes || [];
        item.notes.push(note);
        item.updated_at = new Date().toISOString();
        noteAdded = note;
        updatedItem = item;
        collection = 'volunteerApplications';
        return;
      }

      const iIdx = (state.internshipApplications || []).findIndex((a) => a.id === id);
      if (iIdx !== -1) {
        const item = state.internshipApplications[iIdx] as any;
        item.notes = item.notes || [];
        item.notes.push(note);
        item.updated_at = new Date().toISOString();
        noteAdded = note;
        updatedItem = item;
        collection = 'internshipApplications';
      }
    });

    if (updatedItem) {
      dbStore.syncDocument(collection, id, updatedItem);
    }

    return noteAdded;
  },
};

export const contactRepo = {
  create: (data: Omit<ContactMessage, 'id' | 'status' | 'is_deleted' | 'created_at' | 'updated_at'>) => {
    const newItem: ContactMessage = {
      ...data,
      id: crypto.randomUUID(),
      status: 'new',
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => {
      state.contactMessages.push(newItem);
      if (data.newsletter_subscription && data.email) {
        const exists = state.newsletterSubscribers.some(
          (s) => s.email.toLowerCase() === data.email.toLowerCase()
        );
        if (!exists) {
          const sub = {
            id: crypto.randomUUID(),
            email: data.email,
            subscribed_at: new Date().toISOString(),
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          state.newsletterSubscribers.push(sub);
          dbStore.syncDocument('newsletterSubscribers', sub.id, sub);
        }
      }
    });
    dbStore.syncDocument('contactMessages', newItem.id, newItem);
    return newItem;
  },

  findAll: () => {
    return dbStore.getState().contactMessages.filter((m) => !m.is_deleted);
  },

  updateStatus: (id: string, status: ContactMessage['status']) => {
    let updated: ContactMessage | null = null;
    dbStore.update((state) => {
      const idx = state.contactMessages.findIndex((m) => m.id === id);
      if (idx !== -1) {
        state.contactMessages[idx].status = status;
        state.contactMessages[idx].updated_at = new Date().toISOString();
        updated = state.contactMessages[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('contactMessages', (updated as ContactMessage).id, updated);
    }
    return updated;
  },
};

export const newsletterRepo = {
  subscribe: (email: string): NewsletterSubscriber => {
    const normalized = email.toLowerCase().trim();
    let subscriber: NewsletterSubscriber | null = null;
    dbStore.update((state) => {
      const existing = state.newsletterSubscribers.find(
        (s) => s.email.toLowerCase() === normalized
      );
      if (existing) {
        existing.is_active = true;
        existing.updated_at = new Date().toISOString();
        subscriber = existing;
      } else {
        const newSub: NewsletterSubscriber = {
          id: crypto.randomUUID(),
          email: normalized,
          subscribed_at: new Date().toISOString(),
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        state.newsletterSubscribers.push(newSub);
        subscriber = newSub;
      }
    });
    if (subscriber) {
      dbStore.syncDocument('newsletterSubscribers', (subscriber as NewsletterSubscriber).id, subscriber);
    }
    return subscriber!;
  },
};

export const donationsRepo = {
  create: (data: {
    program_id: string | null;
    amount: number;
    currency?: string;
    is_anonymous: boolean;
    donor_name?: string | null;
    donor_email?: string | null;
    donor_phone?: string | null;
  }) => {
    const donationId = crypto.randomUUID();
    const orderId = `order_${crypto.randomBytes(8).toString('hex')}`;
    const newDonation: Donation = {
      id: donationId,
      program_id: data.program_id,
      donor_name: data.is_anonymous ? null : data.donor_name || null,
      donor_email: data.is_anonymous ? null : data.donor_email || null,
      donor_phone: data.is_anonymous ? null : data.donor_phone || null,
      is_anonymous: data.is_anonymous,
      amount: data.amount,
      currency: data.currency || 'INR',
      status: 'pending',
      receipt_number: `SCNSWF-REC-${Date.now().toString().slice(-6)}`,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const transaction: DonationTransaction = {
      id: crypto.randomUUID(),
      donation_id: donationId,
      provider: 'razorpay',
      provider_order_id: orderId,
      provider_payment_id: null,
      provider_signature: null,
      raw_payload: {},
      status: 'created',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    dbStore.update((state) => {
      state.donations.push(newDonation);
      state.donationTransactions.push(transaction);
    });
    dbStore.syncDocument('donations', newDonation.id, newDonation);
    dbStore.syncDocument('donationTransactions', transaction.id, transaction);

    return {
      donation: newDonation,
      paymentSession: {
        provider: 'razorpay',
        order_id: orderId,
        checkout_params: {
          key: 'rzp_test_mockKey123',
          amount: data.amount * 100,
          currency: data.currency || 'INR',
          name: 'SCNSWF Foundation',
          description: 'Charitable Donation',
          order_id: orderId,
        },
      },
    };
  },

  findById: (id: string) => {
    return dbStore.getState().donations.find((d) => d.id === id && !d.is_deleted) || null;
  },

  findAll: () => {
    return dbStore.getState().donations.filter((d) => !d.is_deleted);
  },

  findAllFiltered: (options?: {
    status?: string;
    campaignId?: string;
    category?: string;
    q?: string;
    startDate?: string;
    endDate?: string;
    minAmount?: number;
    maxAmount?: number;
    page?: number;
    pageSize?: number;
  }) => {
    let items = dbStore.getState().donations.filter((d) => !d.is_deleted);
    if (options?.status) {
      items = items.filter((d) => d.status === options.status);
    }
    if (options?.campaignId && options.campaignId !== 'all') {
      items = items.filter((d) => d.campaign_id === options.campaignId);
    }
    if (options?.category && options.category !== 'all') {
      const cat = options.category.toLowerCase();
      items = items.filter((d) => (d.category || '').toLowerCase() === cat);
    }
    if (options?.q) {
      const q = options.q.toLowerCase().trim();
      items = items.filter(
        (d) =>
          (d.donor_name && d.donor_name.toLowerCase().includes(q)) ||
          (d.donor_email && d.donor_email.toLowerCase().includes(q)) ||
          (d.receipt_number && d.receipt_number.toLowerCase().includes(q)) ||
          (d.id && d.id.toLowerCase().includes(q))
      );
    }
    if (options?.startDate) {
      const startMs = new Date(options.startDate).getTime();
      if (!Number.isNaN(startMs)) {
        items = items.filter((d) => new Date(d.created_at).getTime() >= startMs);
      }
    }
    if (options?.endDate) {
      const endObj = new Date(options.endDate);
      if (!Number.isNaN(endObj.getTime())) {
        if (options.endDate.length === 10) {
          endObj.setHours(23, 59, 59, 999);
        }
        items = items.filter((d) => new Date(d.created_at).getTime() <= endObj.getTime());
      }
    }
    if (options?.minAmount !== undefined) {
      items = items.filter((d) => d.amount >= options.minAmount!);
    }
    if (options?.maxAmount !== undefined) {
      items = items.filter((d) => d.amount <= options.maxAmount!);
    }
    items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return paginate(items, options?.page, options?.pageSize, '/api/v1/admin/donations');
  },

  createManual: (data: {
    donor_name: string;
    donor_email: string;
    donor_phone?: string;
    amount: number;
    currency?: string;
    method: 'cash' | 'bank_transfer' | 'cheque' | 'online';
    notes?: string;
    program_id?: string | null;
    campaign_id?: string | null;
    category?: string | null;
    is_anonymous?: boolean;
  }) => {
    const donationId = crypto.randomUUID();
    const receiptNo = `SCNSWF-MAN-${Date.now().toString().slice(-6)}`;
    const newDonation: Donation = {
      id: donationId,
      program_id: data.program_id || null,
      campaign_id: data.campaign_id || null,
      category: data.category || null,
      method: data.method,
      notes: data.notes,
      donor_name: data.is_anonymous ? null : data.donor_name,
      donor_email: data.donor_email,
      donor_phone: data.is_anonymous ? null : data.donor_phone || null,
      is_anonymous: Boolean(data.is_anonymous),
      amount: data.amount,
      currency: data.currency || 'INR',
      status: 'succeeded',
      receipt_number: receiptNo,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    dbStore.update((state) => {
      state.donations.push(newDonation);
    });
    dbStore.syncDocument('donations', newDonation.id, newDonation);
    return newDonation;
  },

  updateStatus: (id: string, status: Donation['status']): Donation | null => {
    let updated: Donation | null = null;
    dbStore.update((state) => {
      const idx = state.donations.findIndex((d) => d.id === id);
      if (idx !== -1) {
        state.donations[idx].status = status;
        state.donations[idx].updated_at = new Date().toISOString();
        updated = state.donations[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('donations', (updated as Donation).id, updated);
    }
    return updated;
  },
};

export const documentsRepo = {
  findAnnualReports: (options?: { status?: string }) => {
    let items = dbStore.getState().annualReports;
    if (options?.status) {
      items = items.filter((r) => r.status === options.status);
    }
    items.sort((a, b) => b.year - a.year);
    return items;
  },

  findDocuments: (options?: { visibility?: string; category?: string }) => {
    let items = dbStore.getState().documents;
    if (options?.visibility) {
      items = items.filter((d) => d.visibility === options.visibility);
    }
    if (options?.category) {
      items = items.filter((d) => d.category === options.category);
    }
    return items;
  },

  createDocument: (data: Omit<DocumentItem, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: DocumentItem = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.documents.push(newItem));
    dbStore.syncDocument('documents', newItem.id, newItem);
    return newItem;
  },

  createAnnualReport: (data: Omit<AnnualReport, 'id' | 'created_at' | 'updated_at'>) => {
    const newItem: AnnualReport = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    dbStore.update((state) => state.annualReports.push(newItem));
    dbStore.syncDocument('annualReports', newItem.id, newItem);
    return newItem;
  },
};

export const campaignsRepo = {
  findAll: () => {
    return [...(dbStore.getState().campaigns || [])].sort((a, b) => {
      if (a.is_featured && !b.is_featured) return -1;
      if (!a.is_featured && b.is_featured) return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  },

  findById: (id: string) => {
    return (dbStore.getState().campaigns || []).find((c) => c.id === id) || null;
  },

  create: (data: Omit<Campaign, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newItem: Campaign = {
      ...data,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    dbStore.update((state) => {
      state.campaigns = state.campaigns || [];
      if (newItem.is_featured) {
        state.campaigns.forEach((c) => {
          c.is_featured = false;
        });
      }
      state.campaigns.push(newItem);
    });
    dbStore.syncDocument('campaigns', newItem.id, newItem);
    return newItem;
  },

  update: (id: string, data: Partial<Campaign>): Campaign | null => {
    let updated: Campaign | null = null;
    dbStore.update((state) => {
      state.campaigns = state.campaigns || [];
      const idx = state.campaigns.findIndex((c) => c.id === id);
      if (idx !== -1) {
        if (data.is_featured) {
          state.campaigns.forEach((c) => {
            c.is_featured = false;
          });
        }
        state.campaigns[idx] = {
          ...state.campaigns[idx],
          ...data,
          updated_at: new Date().toISOString(),
        };
        updated = state.campaigns[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('campaigns', id, updated);
    }
    return updated;
  },

  togglePause: (id: string): Campaign | null => {
    let updated: Campaign | null = null;
    dbStore.update((state) => {
      state.campaigns = state.campaigns || [];
      const idx = state.campaigns.findIndex((c) => c.id === id);
      if (idx !== -1) {
        const current = state.campaigns[idx];
        const nextStatus = current.status === 'paused' ? 'active' : 'paused';
        state.campaigns[idx] = {
          ...current,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        };
        updated = state.campaigns[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('campaigns', id, updated);
    }
    return updated;
  },
};

export { dbStore };

export const usersRepo = {
  findByEmail: (email: string) => {
    const normalized = email.toLowerCase().trim();
    return dbStore.getState().users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  findById: (id: string) => {
    return dbStore.getState().users.find((u) => u.id === id) || null;
  },

  findProfileByUserId: (userId: string) => {
    return dbStore.getState().adminProfiles.find((p) => p.userId === userId) || null;
  },

  create: (user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newUser: User = {
      ...user,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    dbStore.update((state) => {
      state.users.push(newUser);
    });
    dbStore.syncDocument('users', newUser.id, newUser);
    return newUser;
  },

  updatePassword: (id: string, passwordHash: string, salt: string): User | null => {
    let updated: User | null = null;
    dbStore.update((state) => {
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx !== -1) {
        state.users[idx].passwordHash = passwordHash;
        state.users[idx].salt = salt;
        state.users[idx].updatedAt = new Date().toISOString();
        updated = state.users[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('users', (updated as User).id, updated);
    }
    return updated;
  },

  findAll: (options?: {
    q?: string;
    role?: string;
    systemRole?: string;
    status?: string;
    verified?: boolean;
    page?: number;
    pageSize?: number;
  }) => {
    let users = [...dbStore.getState().users];
    if (options?.q) {
      const q = options.q.toLowerCase().trim();
      users = users.filter((u) => {
        const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
        return (
          fullName.includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone && u.phone.includes(q))
        );
      });
    }
    if (options?.role) {
      users = users.filter(
        (u) => u.role === options.role || u.registrationRole === options.role
      );
    }
    if (options?.systemRole) {
      users = users.filter((u) => {
        const sr =
          u.systemRole ||
          (u.role === 'super_admin' ? 'superadmin' : u.isStaff ? 'staff' : 'user');
        return sr === options.systemRole;
      });
    }
    if (options?.status) {
      users = users.filter((u) => {
        const st = u.status || (u.isActive ? 'active' : 'suspended');
        return st === options.status;
      });
    }
    if (options?.verified !== undefined) {
      users = users.filter((u) => Boolean(u.emailVerified) === options.verified);
    }
    users.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return paginate(users, options?.page, options?.pageSize, '/api/v1/admin/users');
  },

  update: (id: string, data: Partial<User>): User | null => {
    let updated: User | null = null;
    dbStore.update((state) => {
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx !== -1) {
        state.users[idx] = {
          ...state.users[idx],
          ...data,
          updatedAt: new Date().toISOString(),
        };
        updated = state.users[idx];
      }
    });
    if (updated) {
      dbStore.syncDocument('users', id, updated);
    }
    return updated;
  },

  suspend: (id: string): User | null => {
    return usersRepo.update(id, { status: 'suspended', isActive: false });
  },

  reactivate: (id: string): User | null => {
    return usersRepo.update(id, { status: 'active', isActive: true });
  },

  delete: (id: string): boolean => {
    let deleted = false;
    dbStore.update((state) => {
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx !== -1) {
        state.users.splice(idx, 1);
        deleted = true;
      }
    });
    if (deleted) {
      dbStore.deleteDocument('users', id);
    }
    return deleted;
  },

  changeSystemRole: (id: string, systemRole: 'user' | 'staff' | 'superadmin'): User | null => {
    const isStaff = systemRole === 'staff' || systemRole === 'superadmin';
    const role = systemRole === 'superadmin' ? 'super_admin' : systemRole === 'staff' ? 'admin' : 'volunteer';
    return usersRepo.update(id, { systemRole, isStaff, role });
  },
};

export const auditRepo = {
  log: (log: Omit<AuditLog, 'id' | 'timestamp'>) => {
    const entry: AuditLog = {
      ...log,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
    dbStore.update((state) => state.auditLogs.push(entry));
    dbStore.syncDocument('auditLogs', entry.id, entry);
    return entry;
  },

  findAll: () => {
    return dbStore.getState().auditLogs;
  },

  findAllFiltered: (options?: {
    actorId?: string;
    action?: string;
    entityType?: string;
    page?: number;
    pageSize?: number;
  }) => {
    let logs = [...dbStore.getState().auditLogs];
    if (options?.actorId) {
      logs = logs.filter((l) => l.actor_user_id === options.actorId || l.actor_email === options.actorId);
    }
    if (options?.action) {
      logs = logs.filter((l) => l.action.toLowerCase().includes(options.action!.toLowerCase()));
    }
    if (options?.entityType) {
      logs = logs.filter((l) => l.entity_type.toLowerCase() === options.entityType!.toLowerCase());
    }
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return paginate(logs, options?.page, options?.pageSize, '/api/v1/admin/audit');
  },

  findById: (id: string) => {
    return dbStore.getState().auditLogs.find((l) => l.id === id) || null;
  },
};
