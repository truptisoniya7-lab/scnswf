import { z } from 'zod';

export const programQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  page_size: z.coerce.number().min(1).max(100).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  search: z.string().optional(),
});

export const createProgramSchema = z.object({
  slug: z.string().min(2).max(160),
  title: z.string().min(2).max(200),
  summary: z.string().trim().max(500),
  description: z.string().trim().max(20000),
  problem_addressed: z.string().trim().max(2000),
  geographical_coverage: z.string().trim().max(500),
  key_services: z.array(z.string().trim().min(1).max(200)).max(30).transform(services => [...new Set(services)]).optional(),
  operational_approach: z.string().trim().max(2000).optional(),
  operational_status: z.enum(['', 'planned', 'active', 'completed', 'on_hold']).optional(),
  cover_image_url: z.string().trim().max(2000).refine(value => {
    if (/^\/(?![\/\\])/.test(value) && !value.includes('\\')) return true;
    try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
  }, 'Enter an HTTP(S) URL or a site-relative image path.').nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  display_order: z.number().int().default(0),
});

export const updateProgramSchema = createProgramSchema.partial();

export const createServiceSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(10),
  display_order: z.number().int().default(0),
});
