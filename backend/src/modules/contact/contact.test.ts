import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { type TokenPayload } from '../../utils/security';
import { issueTokens } from '../../services/session.service';
import { usersRepo } from '../../db';

const app = createApp();
const inbox = '/api/v1/admin/contact/';
const bearer = async (role: TokenPayload['role'], systemRole?: TokenPayload['systemRole']) => {
  const email = role + '@example.invalid';
  const user = usersRepo.create({ email, firstName: 'Local', lastName: 'Tester', role, systemRole, isActive: true });
  return 'Bearer ' + (await issueTokens({ userId: user.id, email, role, systemRole })).access;
};

describe('Contact Messages inbox', () => {
  it('puts a public submission in the shared Super Admin and staff inbox', async () => {
    const message = {
      first_name: 'Test', last_name: 'Visitor', email: 'contact-qa@example.invalid',
      phone: '0000000000', subject: 'Contact inbox integration test',
      message: 'A synthetic inquiry submitted through the public contact endpoint.',
      newsletter_subscription: false,
    };
    const submitted = await request(app).post('/api/v1/contact/').send(message);
    expect(submitted.status).toBe(201);
    expect(submitted.body.data).toMatchObject({ status: 'new' });
    const { id } = submitted.body.data;
    const staff = await bearer('admin', 'staff');
    const superAdmin = await bearer('super_admin', 'superadmin');
    for (const token of [staff, superAdmin, await bearer('applications_reviewer')]) {
      const result = await request(app).get(inbox).set('Authorization', token);
      expect(result.status).toBe(200);
      expect(result.body.data.find((entry: { id: string }) => entry.id === id))
        .toMatchObject({ ...message, id, status: 'new' });
    }
    const update = await request(app).patch(inbox + id + '/status')
      .set('Authorization', staff).send({ status: 'read' });
    expect(update.status).toBe(200);
    const shared = await request(app).get(inbox).set('Authorization', superAdmin);
    expect(shared.body.data.find((entry: { id: string }) => entry.id === id)).toMatchObject({ status: 'read' });
  });

  it('keeps contact details out of anonymous and regular user sessions', async () => {
    expect((await request(app).get(inbox)).status).toBe(401);
    const regularUser = await bearer('volunteer', 'user');
    expect((await request(app).get(inbox).set('Authorization', regularUser)).status).toBe(403);
    const update = await request(app).patch(inbox + 'test/status')
      .set('Authorization', regularUser).send({ status: 'responded' });
    expect(update.status).toBe(403);
  });
});
