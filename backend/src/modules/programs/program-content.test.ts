import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { usersRepo, programsRepo } from '../../db';
import { issueTokens } from '../../services/session.service';

const app = createApp();
const admin = '/api/v1/admin/content/programs';
const publicPrograms = '/api/v1/programs';
const auth = async (role: 'super_admin' | 'admin' | 'volunteer') => {
  const email = 'program-' + role + '-' + crypto.randomUUID() + '@example.invalid';
  const user = usersRepo.create({ email, firstName: 'Local', lastName: 'Tester', role, isActive: true });
  return 'Bearer ' + (await issueTokens({ userId: user.id, email, role })).access;
};
const payload = {
  title: 'Synthetic LifeSaver Challenge',
  slug: 'qa-lifesaver-challenge',
  summary: 'Synthetic emergency response competition.',
  description: 'A synthetic test of program-specific content, not a real event.',
  geographical_coverage: 'Test campus',
  problem_addressed: 'Emergency skills education',
  operational_approach: 'Supervised training manikins',
  operational_status: 'planned',
  key_services: [' CPR demonstration ', 'First aid workshop', 'CPR demonstration'],
  cover_image_url: null,
  status: 'published',
  display_order: 7,
};

describe('Program content editor', () => {
  it('stores and returns each program’s services and snapshot in admin, list, and details', async () => {
    const superAdmin = await auth('super_admin');
    const created = await request(app).post(admin).set('Authorization', superAdmin).send(payload);
    expect(created.status).toBe(201);
    const expected = { ...payload, key_services: ['CPR demonstration', 'First aid workshop'] };
    const id = created.body.data.id;
    expect(programsRepo.findById(id)).toMatchObject(expected);
    const detail = await request(app).get(publicPrograms + '/' + payload.slug);
    expect(detail.body.data).toMatchObject(expected);
    const listing = await request(app).get(publicPrograms);
    expect(listing.body.data.find((p: any) => p.id === id)).toMatchObject(expected);
    const adminList = await request(app).get(admin).set('Authorization', superAdmin);
    expect(adminList.body.data.find((p: any) => p.id === id)).toMatchObject(expected);

    const staff = await auth('admin');
    const updated = await request(app).patch(admin + '/' + id).set('Authorization', staff).send({
      key_services: [], operational_approach: 'Revised planned activity', operational_status: 'completed',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ ...expected, key_services: [], operational_approach: 'Revised planned activity', operational_status: 'completed' });
    expect((await request(app).get(publicPrograms + '/' + payload.slug)).body.data.key_services).toEqual([]);
    expect((await request(app).post(admin).set('Authorization', superAdmin).send(payload)).status).toBe(409);
  });

  it('suppresses old generated placeholders and retains actual legacy services without replacing them', async () => {
    const legacy = programsRepo.create({
      slug: 'qa-old-custom', title: 'Old custom program', summary: 'Custom', description: 'Old content',
      geographical_coverage: 'Odisha and eastern districts',
      problem_addressed: 'Health disparities in underserved communities.',
      cover_image_url: null, status: 'published', display_order: 8,
    });
    const detail = await request(app).get(publicPrograms + '/' + legacy.slug);
    expect(detail.body.data).toMatchObject({ key_services: [], geographical_coverage: '', problem_addressed: '' });
    const seeded = await request(app).get(publicPrograms + '/healthcare-medical-relief');
    expect(seeded.body.data.key_services).toContain('Mobile Health Clinics & Ambulance Outreach');
    const staff = await auth('admin');
    const updated = await request(app).patch(admin + '/' + legacy.id).set('Authorization', staff).send({
      key_services: ['Custom workshop'], geographical_coverage: 'Odisha and eastern districts',
      operational_approach: '', problem_addressed: 'Education', operational_status: 'active',
    });
    expect(updated.status).toBe(200);
    expect((await request(app).get(publicPrograms + '/' + legacy.slug)).body.data).toMatchObject({
      key_services: ['Custom workshop'], geographical_coverage: 'Odisha and eastern districts',
      operational_status: 'active', problem_addressed: 'Education',
    });
  });

  it('rejects invalid data and unauthorized writes; drafts are not public', async () => {
    const superAdmin = await auth('super_admin');
    const volunteer = await auth('volunteer');
    expect((await request(app).post(admin).send(payload)).status).toBe(401);
    expect((await request(app).post(admin).set('Authorization', volunteer).send(payload)).status).toBe(403);
    expect((await request(app).post(admin).set('Authorization', superAdmin).send({ ...payload, slug: 'qa-invalid', key_services: [' '] })).status).toBe(400);
    const draft = await request(app).post(admin).set('Authorization', superAdmin).send({
      ...payload, slug: 'qa-draft-program', status: 'draft', key_services: [], operational_status: '',
    });
    expect(draft.status).toBe(201);
    expect((await request(app).get(publicPrograms + '/qa-draft-program')).status).toBe(404);
    expect((await request(app).patch(admin + '/' + draft.body.data.id).set('Authorization', volunteer).send({ status: 'published' })).status).toBe(403);
    expect((await request(app).patch(admin + '/' + draft.body.data.id).set('Authorization', superAdmin).send({ operational_status: 'wrong' })).status).toBe(400);
  });
});
