import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { type TokenPayload } from '../../utils/security';
import { issueTokens } from '../../services/session.service';
import { usersRepo } from '../../db';

const app = createApp();
const inbox = '/api/v1/admin/partnership-requests';
const bearer = async (role: TokenPayload['role'], systemRole?: TokenPayload['systemRole']) => {
  const email = 'partner-' + role + '@example.invalid';
  const user = usersRepo.create({ email, firstName: 'Local', lastName: 'Tester', role, systemRole, isActive: true });
  return 'Bearer ' + (await issueTokens({ userId: user.id, email, role, systemRole })).access;
};

describe('Partnership Requests inbox', () => {
  it('shows website submissions in both Staff and Super Admin without re-submitting them', async () => {
    const payload = {
      organization_name: 'Synthetic QA Organization',
      contact_person: 'QA Tester',
      email: 'partnership-qa@example.invalid',
      phone: '0000000000',
      partnership_type: 'CSR Project Sponsorship',
      message: 'Synthetic test partnership inquiry only.',
    };
    const submitted = await request(app).post('/api/v1/applications/partnership/').send(payload);
    expect(submitted.status).toBe(201);
    const { id } = submitted.body.data;
    for (const token of [await bearer('admin', 'staff'), await bearer('super_admin', 'superadmin')]) {
      const listed = await request(app).get(inbox).set('Authorization', token);
      expect(listed.status).toBe(200);
      expect(listed.body.data.find((entry: { id: string }) => entry.id === id)).toMatchObject({ ...payload, id, status: 'new' });
    }
  });

  it('rejects signed-out visitors and ordinary volunteers', async () => {
    expect((await request(app).get(inbox)).status).toBe(401);
    const token = await bearer('volunteer', 'user');
    expect((await request(app).get(inbox).set('Authorization', token)).status).toBe(403);
  });
});
