import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/eventflow_platform_test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_eventflow_tests_12345';

const { default: app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { Organization } = await import('../src/modules/organization/organization.model.js');

describe('Phase 1: Organization Auth & Multi-Tenant Foundation', () => {
  before(async () => {
    await connectDatabase(process.env.MONGODB_URI);
  });

  beforeEach(async () => {
    await Organization.deleteMany({});
  });

  after(async () => {
    await Organization.deleteMany({});
    await disconnectDatabase();
  });

  it('GET /api/v1/health returns healthy response', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('POST /api/v1/auth/register validates input and creates an organization without leaking passwordHash', async () => {
    const invalidRes = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      phone: '12',
      password: '123'
    });
    assert.equal(invalidRes.statusCode, 400);
    assert.equal(invalidRes.body.success, false);
    assert.ok(Array.isArray(invalidRes.body.errors));
    assert.ok(invalidRes.body.errors.length >= 3);

    const payload = {
      name: 'Acme Events',
      email: 'team@acme.org',
      phone: '+91 98765 43210',
      password: 'SecurePassword123',
      description: 'Community tech conferences'
    };

    const res = await request(app).post('/api/v1/auth/register').send(payload);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.organization.name, 'Acme Events');
    assert.equal(res.body.data.organization.email, 'team@acme.org');
    assert.equal(res.body.data.organization.passwordHash, undefined);
    assert.equal(res.body.data.organization.isActive, true);

    const dupRes = await request(app).post('/api/v1/auth/register').send(payload);
    assert.equal(dupRes.statusCode, 409);
    assert.equal(dupRes.body.success, false);
  });

  it('POST /api/v1/auth/login authenticates valid credentials and rejects invalid ones', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Beta Org',
      email: 'beta@org.com',
      phone: '+1 555 234 5678',
      password: 'Password123!'
    });

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: 'beta@org.com',
      password: 'WrongPassword'
    });
    assert.equal(badRes.statusCode, 401);
    assert.equal(badRes.body.success, false);

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'beta@org.com',
      password: 'Password123!'
    });
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.success, true);
    assert.ok(okRes.body.data.token);
    assert.equal(okRes.body.data.organization.email, 'beta@org.com');
  });

  it('Protects /api/v1/auth/me and /api/v1/organizations/me, allows profile updates, and blocks deactivated orgs', async () => {
    const unauthRes = await request(app).get('/api/v1/auth/me');
    assert.equal(unauthRes.statusCode, 401);

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Gamma Guild',
      email: 'gamma@guild.org',
      phone: '+91 99887 76655',
      password: 'GammaPassword123'
    });

    const token = regRes.body.data.token;
    const orgId = regRes.body.data.organization.id;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.body.data.organization.id, orgId);

    const updateRes = await request(app)
      .patch('/api/v1/organizations/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Gamma Guild Updated',
        description: 'Updated description',
        isActive: false // must be stripped/ignored by validator
      });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(updateRes.body.data.organization.name, 'Gamma Guild Updated');
    assert.equal(updateRes.body.data.organization.isActive, true);

    await Organization.findByIdAndUpdate(orgId, { isActive: false });

    const deactivatedMeRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(deactivatedMeRes.statusCode, 403);

    const deactivatedLoginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'gamma@guild.org',
      password: 'GammaPassword123'
    });
    assert.equal(deactivatedLoginRes.statusCode, 403);
  });

  it('POST /api/v1/auth/logout succeeds for authenticated org and returns 404 on unknown route', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Delta Org',
      email: 'delta@org.io',
      phone: '+1 222 333 4444',
      password: 'DeltaPassword123'
    });

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${regRes.body.data.token}`);
    assert.equal(logoutRes.statusCode, 200);
    assert.equal(logoutRes.body.success, true);

    const notFoundRes = await request(app).get('/api/v1/nonexistent');
    assert.equal(notFoundRes.statusCode, 404);
    assert.equal(notFoundRes.body.success, false);
  });
});
