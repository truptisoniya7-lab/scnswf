import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { createApp } from './app';
import { env } from './config/env';
import { applicationsRepo, dbStore, usersRepo } from './db';
import { emailService } from './services/email.service';

afterEach(() => vi.restoreAllMocks());

it('submits and approves a volunteer application and internship, and shows both in the member dashboard API', async () => {
  const mocked = vi.spyOn(emailService, 'sendGenericEmail').mockResolvedValue(undefined as never);
  const app = createApp();
  const password = 'IsolatedQaPassword789!';
  const email = 'approval-e2e@example.invalid';
  const register = (email: string) => request(app).post('/api/v1/auth/register').send({email,password,name:'Approval QA'});
  const login = (email: string, password: string) => request(app).post('/api/v1/accounts/auth/login/').send({email,password});
  const auth = (res: any) => 'Bearer ' + res.body.data.access;
  const member = await register(email);
  expect(member.status, JSON.stringify(member.body.error)).toBe(201);
  const staffEmail = 'approval-staff@example.invalid';
  const staffAccount = await register(staffEmail);
  expect(staffAccount.status).toBe(201);
  usersRepo.changeSystemRole(usersRepo.findByEmail(staffEmail)!.id, 'staff');
  const staff = await login(staffEmail,password);
  const superAdmin = await login(env.DEFAULT_ADMIN_EMAIL,env.DEFAULT_ADMIN_PASSWORD);
  expect(staff.status).toBe(200);
  expect(superAdmin.status).toBe(200);
  const dashboard = () => request(app).get('/api/v1/portal/dashboard').set('Authorization',auth(member));
  for (const [kind, fields, reviewer] of [
    ['volunteer', {location:'Odisha QA',skills:'Test automation',availability:'Weekends'},staff],
    ['internship', {education:'QA college',area_of_interest:'Software QA',duration:'One month'},superAdmin],
  ] as const) {
    const submitted = await request(app).post('/api/v1/applications/'+kind+'/').send({name:'Approval QA',email,phone:'0000000000',message:'Isolated synthetic QA application only',...fields});
    expect(submitted.status, JSON.stringify(submitted.body.error)).toBe(201);
    const id = submitted.body.data.id;
    const queue = await request(app).get('/api/v1/admin/applications').query({q:email}).set('Authorization',auth(reviewer));
    expect(queue.status).toBe(200);
    expect(queue.body.data.some((a: any) => a.id === id)).toBe(true);
    expect((await dashboard()).body.data.user.applications).toEqual(expect.arrayContaining([expect.objectContaining({status:'pending'})]));
    const approval = await request(app).patch('/api/v1/admin/applications/'+id+'/status').set('Authorization',auth(reviewer)).send({status:'approved',startDate:'2027-01-15'});
    expect(approval.status, JSON.stringify(approval.body.error)).toBe(200);
    expect(approval.body.data.application.start_date).toBe('2027-01-15');
  }
  const profile = await dashboard();
  expect(profile.status).toBe(200);
  expect(profile.body.data.user.applications).toEqual(expect.arrayContaining(['Volunteer','Internship'].map(type=>expect.objectContaining({type,status:'approved',startDate:'2027-01-15'}))));
  expect(profile.body.data.recentActivities.map((a:any)=>a.text)).toEqual(expect.arrayContaining(['Volunteer application approved','Internship application approved']));
  expect(mocked).toHaveBeenCalledTimes(2);
});

it('approves an older application beyond the first 100 results', async () => {
  vi.spyOn(emailService, 'sendGenericEmail').mockResolvedValue(undefined as never);
  const app = createApp();
  const admin = await request(app).post('/api/v1/accounts/auth/login/').send({email:env.DEFAULT_ADMIN_EMAIL,password:env.DEFAULT_ADMIN_PASSWORD});
  expect(admin.status).toBe(200);
  const seed = {name:'Synthetic QA', email:'old-approval@example.invalid', phone:'0000000000',location:'Odisha QA',skills:'QA',availability:'Weekends',experience:'',message:'Synthetic test'};
  const first = applicationsRepo.createVolunteer(seed);
  dbStore.update(state => {
    const old = state.volunteerApplications.find(a => a.id === first.id)!;
    old.created_at = '2020-01-01T00:00:00.000Z';
    state.volunteerApplications.push(...Array.from({length:101}, (_,i) => ({...old,id:'approval-fixture-'+i,email:'fixture-'+i+'@example.invalid',created_at:'2026-01-01T00:00:00.000Z'})));
  });
  const approved = await request(app).patch('/api/v1/admin/applications/'+first.id+'/status').set('Authorization','Bearer '+admin.body.data.access).send({status:'approved',startDate:'2027-01-15'});
  expect(approved.status).toBe(200);
  expect(approved.body.data.application.start_date).toBe('2027-01-15');
});

it('retains real confirmed event registrations including e1111111 and persists portal profile updates', async () => {
  const app = createApp();
  const email = 'portal-qa@example.invalid';
  const registered = await request(app).post('/api/v1/auth/register').send({
    email,
    password: 'PortalQaPassword123!',
    name: 'Portal QA Member',
  });
  expect(registered.status).toBe(201);
  const token = 'Bearer ' + registered.body.data.access;

  const joined = await request(app)
    .post('/api/v1/portal/events/e1111111-1111-1111-1111-111111111111/join')
    .set('Authorization', token);
  expect(joined.status).toBe(200);
  expect(joined.body.data.joinedEventIds).toContain('e1111111-1111-1111-1111-111111111111');
  expect(joined.body.data.stats.eventsJoined).toBe(1);

  const dashboard = await request(app)
    .get('/api/v1/portal/dashboard')
    .set('Authorization', token);
  expect(dashboard.status).toBe(200);
  expect(dashboard.body.data.joinedEventIds).toContain('e1111111-1111-1111-1111-111111111111');
  expect(dashboard.body.data.stats.eventsJoined).toBe(1);

  const updated = await request(app)
    .put('/api/v1/portal/profile')
    .set('Authorization', token)
    .send({ name: 'Soubhagya', phone: '+91 98765 43210' });
  expect(updated.status).toBe(200);
  expect(updated.body.data.user.name).toBe('Soubhagya');
  expect(updated.body.data.user.phone).toBe('+91 98765 43210');

  const afterProfile = await request(app)
    .get('/api/v1/portal/dashboard')
    .set('Authorization', token);
  expect(afterProfile.status).toBe(200);
  expect(afterProfile.body.data.user.name).toBe('Soubhagya');
  expect(afterProfile.body.data.user.phone).toBe('+91 98765 43210');
});
