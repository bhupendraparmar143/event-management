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
const { RegistrationForm } = await import('../src/modules/registrationForm/registrationForm.model.js');
const { TicketCategory } = await import('../src/modules/ticketCategory/ticketCategory.model.js');
const { validateDynamicSubmission } = await import(
  '../src/modules/registrationForm/registrationForm.dynamicValidator.js'
);

const futureDateISO = (daysAhead = 15) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

describe('Phase 4: Dynamic Registration Form Builder & Ticket Categories', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  beforeEach(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      RegistrationForm.deleteMany({}),
      TicketCategory.deleteMany({})
    ]);
  });

  after(async () => {
    await Promise.all([
      Organization.deleteMany({}),
      Event.deleteMany({}),
      RegistrationForm.deleteMany({}),
      TicketCategory.deleteMany({})
    ]);
    await disconnectDatabase();
  });

  it('Saves custom dynamic form fields, prevents duplicate keys, and validates submissions strictly', async () => {
    const orgA = await request(app).post('/api/v1/auth/register').send({
      name: 'Form Org A',
      email: 'form-a@events.org',
      phone: '+91 98765 00011',
      password: 'Password123!'
    });
    const orgB = await request(app).post('/api/v1/auth/register').send({
      name: 'Form Org B',
      email: 'form-b@events.org',
      phone: '+91 98765 00012',
      password: 'Password123!'
    });

    const tokenA = orgA.body.data.token;
    const tokenB = orgB.body.data.token;

    const evRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Dev Meetup',
        description: 'Developer meetup with custom registration questions.',
        category: 'Technology',
        eventDate: futureDateISO(15),
        startTime: '10:00',
        endTime: '13:00',
        mode: 'offline',
        venue: 'City Hub',
        organizerName: 'Form Org A',
        contactEmail: 'form-a@events.org',
        contactPhone: '+91 98765 00011'
      });

    const eventId = evRes.body.data.event.id;

    // Duplicate keys rejected
    const dupKeyRes = await request(app)
      .put(`/api/v1/events/${eventId}/registration-form`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        fields: [
          { key: 'full_name', label: 'Name', type: 'short_text', required: true, order: 0 },
          { key: 'full_name', label: 'Alias', type: 'short_text', required: false, order: 1 }
        ]
      });
    assert.equal(dupKeyRes.statusCode, 400);

    // Valid custom form with dropdown & number range
    const customFields = [
      { key: 'full_name', label: 'Full Name', type: 'short_text', required: true, validation: { minLength: 2, maxLength: 80 }, order: 0 },
      { key: 'email', label: 'Email', type: 'email', required: true, order: 1 },
      { key: 'phone', label: 'Phone', type: 'phone', required: true, order: 2 },
      { key: 'tshirt', label: 'T-Shirt Size', type: 'dropdown', required: true, options: ['S', 'M', 'L'], order: 3 },
      { key: 'experience', label: 'Years Experience', type: 'number', required: false, validation: { min: 0, max: 50 }, order: 4 }
    ];

    const saveRes = await request(app)
      .put(`/api/v1/events/${eventId}/registration-form`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ fields: customFields });
    assert.equal(saveRes.statusCode, 200);
    assert.equal(saveRes.body.data.form.fields.length, 5);

    // Cross-tenant rejection
    const crossRes = await request(app)
      .get(`/api/v1/events/${eventId}/registration-form`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(crossRes.statusCode, 404);

    // Dynamic submission validation checks
    const unexpectedRes = validateDynamicSubmission(customFields, {
      full_name: 'Alice',
      email: 'alice@example.com',
      phone: '+91 98765 12345',
      tshirt: 'M',
      malicious_key: 'injected'
    });
    assert.equal(unexpectedRes.valid, false);
    assert.ok(unexpectedRes.errors.some((e) => e.field === 'malicious_key'));

    const validSub = validateDynamicSubmission(customFields, {
      full_name: 'Alice',
      email: 'ALICE@example.com',
      phone: '+91 98765 12345',
      tshirt: 'L',
      experience: 4
    });
    assert.equal(validSub.valid, true);
    assert.equal(validSub.sanitized.email, 'alice@example.com');
    assert.equal(validSub.sanitized.experience, 4);
  });

  it('Creates, updates, toggles, and deletes ticket categories with date & tenant checks', async () => {
    const orgA = await request(app).post('/api/v1/auth/register').send({
      name: 'Ticket Org',
      email: 'tickets@events.org',
      phone: '+91 98765 00021',
      password: 'Password123!'
    });

    const token = orgA.body.data.token;
    const evRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Ticketed Summit',
        description: 'Summit with VIP and General passes.',
        category: 'Conference',
        eventDate: futureDateISO(20),
        startTime: '09:00',
        endTime: '17:00',
        mode: 'offline',
        venue: 'Grand Hall',
        organizerName: 'Ticket Org',
        contactEmail: 'tickets@events.org',
        contactPhone: '+91 98765 00021'
      });

    const eventId = evRes.body.data.event.id;

    // End date before start date fails
    const badTicket = await request(app)
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'VIP Pass',
        capacity: 50,
        registrationStartDate: futureDateISO(10),
        registrationEndDate: futureDateISO(5)
      });
    assert.equal(badTicket.statusCode, 400);

    const createRes = await request(app)
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'General Pass',
        description: 'Full access',
        capacity: 150,
        registrationStartDate: futureDateISO(0),
        registrationEndDate: futureDateISO(19),
        isActive: true
      });
    assert.equal(createRes.statusCode, 201);
    const ticketId = createRes.body.data.ticket.id;
    assert.equal(createRes.body.data.ticket.remainingSeats, 150);

    const updateRes = await request(app)
      .patch(`/api/v1/events/${eventId}/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ capacity: 200, isActive: false });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.body.data.ticket.capacity, 200);
    assert.equal(updateRes.body.data.ticket.isActive, false);

    const delRes = await request(app)
      .delete(`/api/v1/events/${eventId}/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.statusCode, 200);
  });
});
