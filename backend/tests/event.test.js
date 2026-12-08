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
const { Registration } = await import('../src/modules/registration/registration.model.js');

const futureDateISO = (daysAhead = 15) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

const registerOrg = async (name, email) => {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    phone: '+91 98765 00000',
    password: 'Password123!'
  });
  return res.body.data;
};

describe('Phase 2: Dashboard Overview & Multi-Tenant Event CRUD', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({})
    ]);
  });

  after(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({})
    ]);
    await disconnectDatabase();
  });

  it('Validates event creation, generates unique slugs, and enforces tenant isolation', async () => {
    const orgA = await registerOrg('Org Alpha', 'alpha@events.org');
    const orgB = await registerOrg('Org Beta', 'beta@events.org');

    const invalidRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send({
        title: 'Bad Event',
        description: 'This event has invalid times and past date.',
        category: 'Technology',
        eventDate: '2020-01-01',
        startTime: '17:00',
        endTime: '09:00',
        mode: 'offline',
        venue: 'Main Hall',
        organizerName: 'Alpha',
        contactEmail: 'alpha@events.org',
        contactPhone: '+91 98765 00000'
      });

    assert.equal(invalidRes.statusCode, 400);
    assert.equal(invalidRes.body.success, false);

    const payload = {
      title: 'TechFest 2027',
      description: 'Annual technology conference with talks and workshops.',
      category: 'Technology',
      eventDate: futureDateISO(20),
      startTime: '09:30',
      endTime: '17:30',
      mode: 'offline',
      venue: 'Bengaluru Convention Center',
      organizerName: 'Org Alpha Team',
      contactEmail: 'contact@alpha.org',
      contactPhone: '+91 98765 43210',
      maxCapacity: 200
    };

    const createRes1 = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${orgA.token}`)
      .send(payload);
    assert.equal(createRes1.statusCode, 201);
    assert.equal(createRes1.body.data.event.slug, 'techfest-2027');

    const createRes2 = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${orgB.token}`)
      .send(payload);
    assert.equal(createRes2.statusCode, 201);
    assert.equal(createRes2.body.data.event.slug, 'techfest-2027-2');

    const orgAEventId = createRes1.body.data.event.id;

    // Tenant isolation checks: Org B cannot read, update, cancel, or delete Org A's event
    const crossGet = await request(app)
      .get(`/api/v1/events/${orgAEventId}`)
      .set('Authorization', `Bearer ${orgB.token}`);
    assert.equal(crossGet.statusCode, 404);

    const crossPatch = await request(app)
      .patch(`/api/v1/events/${orgAEventId}`)
      .set('Authorization', `Bearer ${orgB.token}`)
      .send({ title: 'Hijacked Title' });
    assert.equal(crossPatch.statusCode, 404);

    const crossCancel = await request(app)
      .patch(`/api/v1/events/${orgAEventId}/cancel`)
      .set('Authorization', `Bearer ${orgB.token}`);
    assert.equal(crossCancel.statusCode, 404);

    const crossDelete = await request(app)
      .delete(`/api/v1/events/${orgAEventId}`)
      .set('Authorization', `Bearer ${orgB.token}`);
    assert.equal(crossDelete.statusCode, 404);
  });

  it('Updates, cancels, deletes events and computes dashboard stats from DB records', async () => {
    const org = await registerOrg('Dashboard Org', 'dash@events.org');

    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        title: 'Product Workshop',
        description: 'Hands-on SaaS product design workshop.',
        category: 'Workshop',
        eventDate: futureDateISO(10),
        startTime: '10:00',
        endTime: '14:00',
        mode: 'online',
        venue: 'Zoom Webinar Link',
        organizerName: 'Dashboard Org',
        contactEmail: 'dash@events.org',
        contactPhone: '+91 98765 11111'
      });

    const eventId = createRes.body.data.event.id;

    const dashRes = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${org.token}`);
    assert.equal(dashRes.statusCode, 200);
    assert.equal(dashRes.body.data.stats.totalEvents, 1);
    assert.equal(dashRes.body.data.stats.upcomingEventsCount, 1);
    assert.equal(dashRes.body.data.stats.totalRegistrations, 0);

    const updateRes = await request(app)
      .patch(`/api/v1/events/${eventId}`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ title: 'Product Design Workshop v2' });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.body.data.event.title, 'Product Design Workshop v2');

    const cancelRes = await request(app)
      .patch(`/api/v1/events/${eventId}/cancel`)
      .set('Authorization', `Bearer ${org.token}`);
    assert.equal(cancelRes.statusCode, 200);
    assert.equal(cancelRes.body.data.event.status, 'cancelled');

    const deleteRes = await request(app)
      .delete(`/api/v1/events/${eventId}`)
      .set('Authorization', `Bearer ${org.token}`);
    assert.equal(deleteRes.statusCode, 200);
  });
});
