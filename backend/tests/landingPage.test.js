import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/eventflow_platform_test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_eventflow_tests_12345';

const { default: app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { Organization } = await import('../src/modules/organization/organization.model.js');
const { Event } = await import('../src/modules/event/event.model.js');
const { LandingPage } = await import('../src/modules/landingPage/landingPage.model.js');

const futureDateISO = (daysAhead = 15) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

describe('Phase 3: No-Code Landing Page Builder', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      LandingPage.deleteMany({})
    ]);
  });

  after(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      LandingPage.deleteMany({})
    ]);
    await disconnectDatabase();
  });

  it('Initializes default landing page, saves custom sections/theme, applies templates, and enforces tenant isolation', async () => {
    const orgARes = await request(app).post('/api/v1/auth/register').send({
      name: 'Landing Org A',
      email: 'lp-a@events.org',
      phone: '+91 98765 00001',
      password: 'Password123!'
    });
    const orgBRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Landing Org B',
      email: 'lp-b@events.org',
      phone: '+91 98765 00002',
      password: 'Password123!'
    });

    const tokenA = orgARes.body.data.token;
    const tokenB = orgBRes.body.data.token;

    const eventRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'AI Builders Summit',
        description: 'A full day conference on building practical AI applications.',
        category: 'Conference',
        eventDate: futureDateISO(30),
        startTime: '09:00',
        endTime: '18:00',
        mode: 'offline',
        venue: 'Tech Park Auditorium',
        organizerName: 'Landing Org A',
        contactEmail: 'lp-a@events.org',
        contactPhone: '+91 98765 00001'
      });

    const eventId = eventRes.body.data.event.id;

    // Auto-initializes default landing page
    const getRes = await request(app)
      .get(`/api/v1/events/${eventId}/landing-page`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(getRes.statusCode, 200);
    const lp = getRes.body.data.landingPage;
    assert.equal(lp.hero.heading, 'AI Builders Summit');
    assert.equal(lp.sections.length, 7);

    // Org B cannot access or mutate Org A's landing page
    const crossGet = await request(app)
      .get(`/api/v1/events/${eventId}/landing-page`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(crossGet.statusCode, 404);

    // Reorder sections & customize theme
    const reorderedSections = [...lp.sections].reverse().map((s, idx) => ({
      ...s,
      order: idx
    }));

    const saveRes = await request(app)
      .put(`/api/v1/events/${eventId}/landing-page`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        templateId: 'modern_conference',
        hero: {
          ...lp.hero,
          heading: 'AI Builders Summit 2027'
        },
        highlights: lp.highlights,
        sections: reorderedSections,
        theme: {
          ...lp.theme,
          primaryColor: '#2563eb',
          fontFamily: 'Space Grotesk'
        }
      });

    assert.equal(saveRes.statusCode, 200);
    assert.equal(saveRes.body.data.landingPage.hero.heading, 'AI Builders Summit 2027');
    assert.equal(saveRes.body.data.landingPage.theme.fontFamily, 'Space Grotesk');
    assert.equal(saveRes.body.data.landingPage.sections[0].type, 'contact');

    // Apply template
    const tplRes = await request(app)
      .post(`/api/v1/events/${eventId}/landing-page/apply-template`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ templateId: 'community_meetup' });
    assert.equal(tplRes.statusCode, 200);
    assert.equal(tplRes.body.data.landingPage.templateId, 'community_meetup');
    assert.equal(tplRes.body.data.landingPage.theme.fontFamily, 'Poppins');
  });
});
