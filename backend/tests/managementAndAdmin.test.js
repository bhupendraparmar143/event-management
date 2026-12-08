import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/eventflow_platform_test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_eventflow_tests_12345';

const { default: app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { Organization } = await import('../src/modules/organization/organization.model.js');
const { Event } = await import('../src/modules/event/event.model.js');
const { LandingPage } = await import('../src/modules/landingPage/landingPage.model.js');
const { RegistrationForm } = await import('../src/modules/registrationForm/registrationForm.model.js');
const { TicketCategory } = await import('../src/modules/ticketCategory/ticketCategory.model.js');
const { Registration } = await import('../src/modules/registration/registration.model.js');
const { PlatformAdmin } = await import('../src/modules/admin/admin.model.js');

const offsetDateISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

describe('Phase 6: Event Analytics, Participant CSV Export & Platform Admin', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      LandingPage.deleteMany({}),
      RegistrationForm.deleteMany({}),
      TicketCategory.deleteMany({}),
      Registration.deleteMany({}),
      PlatformAdmin.deleteMany({})
    ]);
  });

  after(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      LandingPage.deleteMany({}),
      RegistrationForm.deleteMany({}),
      TicketCategory.deleteMany({}),
      Registration.deleteMany({}),
      PlatformAdmin.deleteMany({})
    ]);
    await disconnectDatabase();
  });

  it('Provides event analytics, participant search/filter, CSV export, and admin moderation', async () => {
    const adminHash = await bcrypt.hash('AdminPass123!', 10);
    await PlatformAdmin.create({
      name: 'Super Admin',
      email: 'admin@eventflow.io',
      passwordHash: adminHash
    });

    const orgARes = await request(app).post('/api/v1/auth/register').send({
      name: 'Analytics Org',
      email: 'analytics@org.io',
      phone: '+91 98765 00041',
      password: 'Password123!'
    });
    const orgBRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Other Org',
      email: 'other@org.io',
      phone: '+91 98765 00042',
      password: 'Password123!'
    });

    const tokenA = orgARes.body.data.token;
    const orgAId = orgARes.body.data.organization.id;
    const tokenB = orgBRes.body.data.token;

    const evRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'SaaS Builders Conf',
        description: 'Building multi-tenant SaaS products.',
        category: 'Conference',
        eventDate: offsetDateISO(15),
        startTime: '09:00',
        endTime: '17:00',
        mode: 'online',
        venue: 'Live Stream',
        organizerName: 'Analytics Org',
        contactEmail: 'analytics@org.io',
        contactPhone: '+91 98765 00041'
      });
    const eventId = evRes.body.data.event.id;
    const slug = evRes.body.data.event.slug;

    const t1 = await request(app)
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'General Pass',
        capacity: 50,
        registrationStartDate: offsetDateISO(-1),
        registrationEndDate: offsetDateISO(14)
      });
    const ticketId = t1.body.data.ticket.id;

    await request(app)
      .patch(`/api/v1/events/${eventId}/publish`)
      .set('Authorization', `Bearer ${tokenA}`);

    await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: {
          full_name: 'Priya Sharma',
          email: 'priya@example.com',
          phone: '+91 99999 11111'
        }
      });

    await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: ticketId,
        responses: {
          full_name: '=CMD() Ravi',
          email: 'ravi@example.com',
          phone: '+91 88888 22222'
        }
      });

    // Analytics
    const analyticsRes = await request(app)
      .get(`/api/v1/events/${eventId}/analytics`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(analyticsRes.statusCode, 200);
    assert.equal(analyticsRes.body.data.totalRegistrations, 2);
    assert.equal(analyticsRes.body.data.seatsRemaining, 48);
    assert.equal(analyticsRes.body.data.registrationsOverTime.length, 1);

    // Search by phone
    const searchRes = await request(app)
      .get(`/api/v1/events/${eventId}/participants?search=99999`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(searchRes.statusCode, 200);
    assert.equal(searchRes.body.data.participants.length, 1);
    assert.equal(searchRes.body.data.participants[0].participantEmail, 'priya@example.com');

    // CSV export with formula injection sanitization
    const csvRes = await request(app)
      .get(`/api/v1/events/${eventId}/participants/export`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(csvRes.statusCode, 200);
    assert.ok(csvRes.headers['content-type'].includes('text/csv'));
    assert.ok(csvRes.text.includes('priya@example.com'));
    assert.ok(csvRes.text.includes("'=CMD() Ravi"));

    // Cross-tenant rejection on participants
    const crossPart = await request(app)
      .get(`/api/v1/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(crossPart.statusCode, 404);

    // Org token cannot access admin endpoints
    const orgAsAdmin = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(orgAsAdmin.statusCode, 403);

    // Admin login & moderation
    const adminLogin = await request(app).post('/api/v1/admin/login').send({
      email: 'admin@eventflow.io',
      password: 'AdminPass123!'
    });
    assert.equal(adminLogin.statusCode, 200);
    const adminToken = adminLogin.body.data.token;

    const overviewRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overviewRes.statusCode, 200);
    assert.equal(overviewRes.body.data.totalOrganizations, 2);
    assert.equal(overviewRes.body.data.totalRegistrations, 2);

    // Deactivate Org A -> Org A immediately blocked and public event hidden
    await request(app)
      .patch(`/api/v1/admin/organizations/${orgAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    const blockedOrgMe = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(blockedOrgMe.statusCode, 403);

    const hiddenPublic = await request(app).get(`/api/v1/public/events/${slug}`);
    assert.equal(hiddenPublic.statusCode, 404);

    // Reactivate Org A, then take down and restore event
    await request(app)
      .patch(`/api/v1/admin/organizations/${orgAId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });

    const tdRes = await request(app)
      .patch(`/api/v1/admin/events/${eventId}/takedown`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Spam event test' });
    assert.equal(tdRes.statusCode, 200);
    assert.equal(tdRes.body.data.event.status, 'taken_down');

    const hiddenAfterTd = await request(app).get(`/api/v1/public/events/${slug}`);
    assert.equal(hiddenAfterTd.statusCode, 404);

    const restoreRes = await request(app)
      .patch(`/api/v1/admin/events/${eventId}/restore`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(restoreRes.statusCode, 200);
    assert.equal(restoreRes.body.data.event.status, 'draft');
  });
});
