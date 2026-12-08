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
const { RegistrationForm } = await import('../src/modules/registrationForm/registrationForm.model.js');
const { TicketCategory } = await import('../src/modules/ticketCategory/ticketCategory.model.js');
const { Registration } = await import('../src/modules/registration/registration.model.js');

const offsetDateISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

describe('Phase 5: Publishing & Atomic Public Participant Registration', () => {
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
      Registration.deleteMany({})
    ]);
  });

  after(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      LandingPage.deleteMany({}),
      RegistrationForm.deleteMany({}),
      TicketCategory.deleteMany({}),
      Registration.deleteMany({})
    ]);
    await disconnectDatabase();
  });

  it('Enforces publish prerequisites, public visibility, dynamic validation, duplicate checks, and atomic seat locking', async () => {
    const orgRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Public Summit Org',
      email: 'summit@org.io',
      phone: '+91 98765 00031',
      password: 'Password123!'
    });
    const token = orgRes.body.data.token;

    const evRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Cloud Scale 2027',
        description: 'Scaling cloud-native apps in production.',
        category: 'Conference',
        eventDate: offsetDateISO(25),
        startTime: '09:00',
        endTime: '17:00',
        mode: 'offline',
        venue: 'Tech Center',
        organizerName: 'Public Summit Org',
        contactEmail: 'summit@org.io',
        contactPhone: '+91 98765 00031',
        maxCapacity: 2
      });

    const eventId = evRes.body.data.event.id;
    const slug = evRes.body.data.event.slug;

    // Draft event is NOT publicly accessible
    const draftPublic = await request(app).get(`/api/v1/public/events/${slug}`);
    assert.equal(draftPublic.statusCode, 404);

    // Cannot publish without active ticket categories
    const publishNoTicket = await request(app)
      .patch(`/api/v1/events/${eventId}/publish`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(publishNoTicket.statusCode, 400);

    // Create General Pass (capacity 2) and Future Pass (not started)
    const generalTicketRes = await request(app)
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'General Pass',
        capacity: 2,
        registrationStartDate: offsetDateISO(-1),
        registrationEndDate: offsetDateISO(20),
        isActive: true
      });
    const generalTicketId = generalTicketRes.body.data.ticket.id;

    const futureTicketRes = await request(app)
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Late Bird',
        capacity: 10,
        registrationStartDate: offsetDateISO(5),
        registrationEndDate: offsetDateISO(20),
        isActive: true
      });
    const futureTicketId = futureTicketRes.body.data.ticket.id;

    // Publish event
    const pubRes = await request(app)
      .patch(`/api/v1/events/${eventId}/publish`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(pubRes.statusCode, 200);
    assert.equal(pubRes.body.data.event.status, 'published');

    // Public bundle available
    const publicRes = await request(app).get(`/api/v1/public/events/${slug}`);
    assert.equal(publicRes.statusCode, 200);
    assert.equal(publicRes.body.data.event.remainingSeats, 2);

    // Reject unexpected field keys
    const unexpectedRes = await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: generalTicketId,
        responses: {
          full_name: 'Bob',
          email: 'bob@example.com',
          phone: '+91 98765 11111',
          adminOverride: true
        }
      });
    assert.equal(unexpectedRes.statusCode, 400);

    // Reject future ticket registration window
    const futureRegRes = await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: futureTicketId,
        responses: {
          full_name: 'Bob',
          email: 'bob@example.com',
          phone: '+91 98765 11111'
        }
      });
    assert.equal(futureRegRes.statusCode, 400);

    // Successful registration #1
    const reg1 = await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: generalTicketId,
        submissionKey: 'sub-key-1',
        responses: {
          full_name: 'Alice Johnson',
          email: 'alice@example.com',
          phone: '+91 98765 11111'
        }
      });
    assert.equal(reg1.statusCode, 201);
    const regCode = reg1.body.data.registration.registrationCode;
    assert.ok(regCode.startsWith('EF-'));

    // Duplicate email rejected
    const dupEmail = await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: generalTicketId,
        submissionKey: 'sub-key-2',
        responses: {
          full_name: 'Alice Clone',
          email: 'alice@example.com',
          phone: '+91 98765 11111'
        }
      });
    assert.equal(dupEmail.statusCode, 409);

    // Duplicate submissionKey rejected
    const dupSub = await request(app)
      .post(`/api/v1/public/events/${slug}/register`)
      .send({
        ticketCategoryId: generalTicketId,
        submissionKey: 'sub-key-1',
        responses: {
          full_name: 'Other User',
          email: 'other@example.com',
          phone: '+91 98765 11112'
        }
      });
    assert.equal(dupSub.statusCode, 409);

    // Concurrent overbooking check: only 1 seat remains (capacity = 2). Fire 3 concurrent registrations!
    const concurrentResults = await Promise.all([
      request(app)
        .post(`/api/v1/public/events/${slug}/register`)
        .send({
          ticketCategoryId: generalTicketId,
          responses: {
            full_name: 'User Two',
            email: 'user2@example.com',
            phone: '+91 98765 22222'
          }
        }),
      request(app)
        .post(`/api/v1/public/events/${slug}/register`)
        .send({
          ticketCategoryId: generalTicketId,
          responses: {
            full_name: 'User Three',
            email: 'user3@example.com',
            phone: '+91 98765 33333'
          }
        }),
      request(app)
        .post(`/api/v1/public/events/${slug}/register`)
        .send({
          ticketCategoryId: generalTicketId,
          responses: {
            full_name: 'User Four',
            email: 'user4@example.com',
            phone: '+91 98765 44444'
          }
        })
    ]);

    const succeeded = concurrentResults.filter((r) => r.statusCode === 201);
    const rejected = concurrentResults.filter((r) => r.statusCode === 409);
    assert.equal(succeeded.length, 1);
    assert.equal(rejected.length, 2);

    const totalSaved = await Registration.countDocuments({ eventId });
    assert.equal(totalSaved, 2);

    // Confirmation lookup works
    const confRes = await request(app).get(`/api/v1/public/registrations/${regCode}`);
    assert.equal(confRes.statusCode, 200);
    assert.equal(confRes.body.data.registration.registrationCode, regCode);
  });
});
