import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app';
import { env } from '../../config/env';

const app = createApp();

describe('Fundraising & Campaign Admin API', () => {
  let adminToken = '';
  let createdCampaignId = '';

  beforeAll(async () => {
    const loginRes = await request(app).post('/api/v1/accounts/auth/login/').send({
      email: env.DEFAULT_ADMIN_EMAIL,
      password: env.DEFAULT_ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.data.access;
  });

  it('GET /api/v1/admin/fundraising/dashboard returns live dynamic data and all 6 categories', async () => {
    const res = await request(app)
      .get('/api/v1/admin/fundraising/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(Array.isArray(data.campaigns)).toBe(true);
    expect(data.campaigns.length).toBeGreaterThanOrEqual(1);
    expect(data.activeCampaign).toBeTruthy();
    expect(data.causeAllocation).toHaveLength(6);
    expect(data.milestones).toHaveLength(5);
    expect(data.overview.totalRaised).toBe(0);
  });

  it('supports Create, Edit, and Pause/Resume Campaign workflows', async () => {
    const createRes = await request(app)
      .post('/api/v1/admin/campaigns')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Clean Water & Child Nutrition Drive',
        description: 'Delivering fortified nutrition kits and safe water filters across rural villages.',
        category: 'Child Welfare',
        target_amount: 250000,
        start_date: '2026-12-01T00:00:00.000Z',
        end_date: '2027-06-30T23:59:59.000Z',
        status: 'active',
        is_featured: true,
      });

    expect(createRes.status).toBe(201);
    createdCampaignId = createRes.body.data.id;
    expect(createRes.body.data.title).toBe('Clean Water & Child Nutrition Drive');

    const editRes = await request(app)
      .patch(`/api/v1/admin/campaigns/${createdCampaignId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        target_amount: 300000,
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.target_amount).toBe(300000);

    const pauseRes = await request(app)
      .post(`/api/v1/admin/campaigns/${createdCampaignId}/toggle-status`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.status).toBe('paused');

    const resumeRes = await request(app)
      .post(`/api/v1/admin/campaigns/${createdCampaignId}/toggle-status`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.status).toBe('active');
  });

  it('aggregates real manual donations dynamically and respects donor anonymity', async () => {
    // 1. Named donor
    const d1 = await request(app)
      .post('/api/v1/admin/donations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        donor_name: 'Meera Patnaik',
        donor_email: 'meera.patnaik@scnswf-test.org',
        amount: 75000,
        currency: 'INR',
        method: 'bank_transfer',
        campaign_id: createdCampaignId,
        category: 'Child Welfare',
        is_anonymous: false,
      });
    expect(d1.status).toBe(201);

    // 2. Anonymous donor
    const d2 = await request(app)
      .post('/api/v1/admin/donations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        donor_name: 'Hidden Identity',
        donor_email: 'hidden@scnswf-test.org',
        amount: 100000,
        currency: 'INR',
        method: 'online',
        campaign_id: createdCampaignId,
        category: 'Education',
        is_anonymous: true,
      });
    expect(d2.status).toBe(201);

    const dashRes = await request(app)
      .get(`/api/v1/admin/fundraising/dashboard?campaignId=${createdCampaignId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(dashRes.status).toBe(200);
    const data = dashRes.body.data;
    expect(data.overview.totalRaised).toBe(175000);
    expect(data.overview.targetAmount).toBe(300000);
    expect(data.overview.totalDonors).toBe(2);
    expect(data.overview.largestDonation.donorName).toBe('Anonymous Donor');
    expect(data.overview.largestDonation.amount).toBe(100000);

    const anonActivity = data.liveActivity.find((a: any) => a.amount === 100000);
    expect(anonActivity.donorName).toBe('Anonymous Donor');

    const childCat = data.causeAllocation.find((c: any) => c.category === 'Child Welfare');
    expect(childCat.amount).toBe(75000);

    // Verify 25% and 50% milestones completed (175k / 300k = 58.3%)
    const m50 = data.milestones.find((m: any) => m.key === '50');
    const m75 = data.milestones.find((m: any) => m.key === '75');
    expect(m50.state).toBe('completed');
    expect(m75.state).toBe('ongoing');
  });
});
