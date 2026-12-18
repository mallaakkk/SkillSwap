'use strict';
/**
 * Automated API tests for the three required journeys.
 * Run with:  npm test
 * Each test file run uses a fresh temporary SQLite file, never data/skillswap.db.
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createApp } = require('../src/app');
const { openDatabase } = require('../src/db');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillswap-test-'));
const dbFile = path.join(tmpDir, 'test.db');
let db;
let app;

/** Registers a student and returns a supertest agent that keeps their cookie. */
async function student(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: 'Password123' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  agent.user = res.body.user;
  return agent;
}

let malak, ahmed, sara;
let sqlListingId;

before(async () => {
  db = openDatabase(dbFile);
  app = createApp({ db });
  malak = await student('Malak Emad', 'malak@test.edu');
  ahmed = await student('Ahmed Elsayed', 'ahmed@test.edu');
  sara = await student('Sara Hassan', 'sara@test.edu');
});

after(() => {
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Authentication', () => {
  test('rejects duplicate email (case-insensitive)', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Copy', email: 'MALAK@test.edu', password: 'Password123' });
    assert.equal(res.status, 409);
  });

  test('rejects short password and invalid email with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'X Y', email: 'nope', password: '123' });
    assert.equal(res.status, 400);
    assert.ok(res.body.fields.email);
    assert.ok(res.body.fields.password);
  });

  test('wrong password gives 401 and never returns the hash', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'ahmed@test.edu', password: 'wrongpass' });
    assert.equal(bad.status, 401);
    const good = await request(app).post('/api/auth/login').send({ email: 'ahmed@test.edu', password: 'Password123' });
    assert.equal(good.status, 200);
    assert.equal(good.body.user.password_hash, undefined);
    assert.match(good.headers['set-cookie'][0], /HttpOnly/);
  });

  test('rejects a password longer than 72 bytes instead of cutting it short', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Long Pass', email: 'long1@test.edu', password: 'a'.repeat(72) + 'X' });
    assert.equal(res.status, 400);
    assert.ok(res.body.fields.password);
  });

  test('a password that only shares the first 72 bytes cannot sign in', async () => {
    const reg = await request(app).post('/api/auth/register')
      .send({ name: 'Edge Case', email: 'long2@test.edu', password: 'b'.repeat(72) });
    assert.equal(reg.status, 201);
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'long2@test.edu', password: 'b'.repeat(72) + 'not-my-password' });
    assert.equal(res.status, 401);
  });

  test('protected routes return 401 when signed out', async () => {
    const res = await request(app).post('/api/listings').send({ title: 'x' });
    assert.equal(res.status, 401);
  });
});

describe('J2: Create a skill listing', () => {
  test('valid POST creates an active listing owned by the signed-in user', async () => {
    const res = await ahmed.post('/api/listings').send({
      title: '  SQL queries and joins  ',
      category: 'Programming',
      description: 'From SELECT basics to JOINs and GROUP BY.',
      availability: 'Evenings'
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.listing.title, 'SQL queries and joins', 'whitespace is trimmed');
    assert.equal(res.body.listing.status, 'active');
    assert.equal(res.body.listing.owner_id, ahmed.user.id);
    sqlListingId = res.body.listing.id;

    const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(sqlListingId);
    assert.equal(row.title, 'SQL queries and joins', 'record is in the database');
  });

  test('owner_id in the body is ignored (cannot post as someone else)', async () => {
    const res = await ahmed.post('/api/listings').send({
      title: 'Spoof attempt', category: 'Other', description: 'Trying to set owner_id manually.', owner_id: malak.user.id
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.listing.owner_id, ahmed.user.id);
  });

  const invalid = [
    ['missing title', { category: 'Programming', description: 'A valid description here.' }, 'title'],
    ['blank title (spaces only)', { title: '     ', category: 'Programming', description: 'A valid description here.' }, 'title'],
    ['overlong title (81 chars)', { title: 'a'.repeat(81), category: 'Programming', description: 'A valid description here.' }, 'title'],
    ['overlong description (1001 chars)', { title: 'Valid title', category: 'Programming', description: 'd'.repeat(1001) }, 'description'],
    ['category not on the allow-list', { title: 'Valid title', category: 'Hacking', description: 'A valid description here.' }, 'category'],
    ['title sent as a number', { title: 12345, category: 'Programming', description: 'A valid description here.' }, 'title']
  ];
  for (const [name, body, field] of invalid) {
    test(`rejects ${name} with 400 and saves nothing`, async () => {
      const before = db.prepare('SELECT COUNT(*) AS n FROM listings').get().n;
      const res = await ahmed.post('/api/listings').send(body);
      assert.equal(res.status, 400);
      assert.ok(res.body.fields[field], `expected an error on "${field}"`);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM listings').get().n, before);
    });
  }

  test('malformed JSON body returns 400, not 500', async () => {
    const res = await ahmed.post('/api/listings').set('Content-Type', 'application/json').send('{"title": ');
    assert.equal(res.status, 400);
  });

  test('only the owner can edit or delete a listing', async () => {
    const edit = await sara.put(`/api/listings/${sqlListingId}`).send({ title: 'Hijacked' });
    assert.equal(edit.status, 403);
    const del = await sara.delete(`/api/listings/${sqlListingId}`);
    assert.equal(del.status, 403);
    const ok = await ahmed.put(`/api/listings/${sqlListingId}`).send({ availability: 'Sun–Thu evenings' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.listing.availability, 'Sun–Thu evenings');
  });
});

describe('J1: Browse and search listings', () => {
  before(async () => {
    await malak.post('/api/listings').send({ title: 'Intro to HTML & CSS', category: 'Programming', description: 'Your first responsive page.' });
    await malak.post('/api/listings').send({ title: 'Figma basics', category: 'Design', description: 'Frames, auto-layout and components.' });
    await sara.post('/api/listings').send({ title: 'Conversational French', category: 'Languages', description: 'Everyday French practice.' });
    const hidden = await sara.post('/api/listings').send({ title: 'Hidden French grammar', category: 'Languages', description: 'Should not show in search.' });
    await sara.put(`/api/listings/${hidden.body.listing.id}`).send({ status: 'inactive' });
  });

  test('lists all active listings without signing in', async () => {
    const res = await request(app).get('/api/listings');
    assert.equal(res.status, 200);
    assert.ok(res.body.count >= 4);
    assert.ok(res.body.listings.every((l) => l.status === 'active'));
    assert.ok(res.body.listings[0].owner_name, 'includes provider name');
  });

  test('search by skill name is case-insensitive', async () => {
    const res = await request(app).get('/api/listings').query({ q: 'french' });
    assert.deepEqual(res.body.listings.map((l) => l.title), ['Conversational French']);
  });

  test('inactive listings are excluded from search', async () => {
    const res = await request(app).get('/api/listings').query({ q: 'grammar' });
    assert.equal(res.body.count, 0);
  });

  test('filter by category', async () => {
    const res = await request(app).get('/api/listings').query({ category: 'Design' });
    assert.equal(res.body.count, 1);
    assert.equal(res.body.listings[0].title, 'Figma basics');
  });

  test('search + category combined', async () => {
    const res = await request(app).get('/api/listings').query({ q: 'SQL', category: 'Programming' });
    assert.deepEqual(res.body.listings.map((l) => l.title), ['SQL queries and joins']);
  });

  test('no match returns an empty list (UI shows empty state)', async () => {
    const res = await request(app).get('/api/listings').query({ q: 'underwater basket weaving' });
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 0);
    assert.deepEqual(res.body.listings, []);
  });

  test('LIKE wildcards are treated literally', async () => {
    const res = await request(app).get('/api/listings').query({ q: '%' });
    assert.equal(res.body.count, 0);
  });

  test('unknown category is rejected', async () => {
    const res = await request(app).get('/api/listings').query({ category: 'Nope' });
    assert.equal(res.status, 400);
  });
});

describe('J3: Review and update requests', () => {
  let requestId;

  test('a student can request another student\'s listing', async () => {
    const res = await malak.post(`/api/listings/${sqlListingId}/requests`).send({ message: 'I need JOINs for my project.' });
    assert.equal(res.status, 201);
    assert.equal(res.body.request.status, 'pending');
    assert.equal(res.body.request.owner_email, undefined, 'emails hidden until accepted');
    requestId = res.body.request.id;
  });

  test('duplicate open request is blocked', async () => {
    const res = await malak.post(`/api/listings/${sqlListingId}/requests`).send({});
    assert.equal(res.status, 409);
  });

  test('cannot request your own listing', async () => {
    const res = await ahmed.post(`/api/listings/${sqlListingId}/requests`).send({});
    assert.equal(res.status, 400);
  });

  test('request appears in owner "received" and requester "sent"', async () => {
    const rec = await ahmed.get('/api/requests/received');
    assert.ok(rec.body.requests.some((r) => r.id === requestId && r.role === 'owner'));
    const sent = await malak.get('/api/requests/sent');
    assert.ok(sent.body.requests.some((r) => r.id === requestId && r.role === 'requester'));
  });

  test('a non-participant cannot view the request (403)', async () => {
    const res = await sara.get(`/api/requests/${requestId}`);
    assert.equal(res.status, 403);
  });

  test('UNAUTHORIZED: a different student cannot accept it (403) and DB is unchanged', async () => {
    const res = await sara.patch(`/api/requests/${requestId}`).send({ status: 'accepted' });
    assert.equal(res.status, 403);
    assert.equal(db.prepare('SELECT status FROM requests WHERE id = ?').get(requestId).status, 'pending');
  });

  test('UNAUTHORIZED: the requester cannot accept their own request (403)', async () => {
    const res = await malak.patch(`/api/requests/${requestId}`).send({ status: 'accepted' });
    assert.equal(res.status, 403);
  });

  test('signed-out PATCH is rejected (401)', async () => {
    const res = await request(app).patch(`/api/requests/${requestId}`).send({ status: 'accepted' });
    assert.equal(res.status, 401);
  });

  test('cannot jump from pending straight to completed (409)', async () => {
    const res = await ahmed.patch(`/api/requests/${requestId}`).send({ status: 'completed' });
    assert.equal(res.status, 409);
  });

  test('invalid status value is rejected (400)', async () => {
    const res = await ahmed.patch(`/api/requests/${requestId}`).send({ status: 'approved' });
    assert.equal(res.status, 400);
  });

  test('AUTHORIZED: owner accepts; status saved in DB; contact emails now shared', async () => {
    const res = await ahmed.patch(`/api/requests/${requestId}`).send({ status: 'accepted' });
    assert.equal(res.status, 200);
    assert.equal(res.body.request.status, 'accepted');
    assert.equal(res.body.request.requester_email, 'malak@test.edu');
    assert.equal(db.prepare('SELECT status FROM requests WHERE id = ?').get(requestId).status, 'accepted');

    const requesterView = await malak.get(`/api/requests/${requestId}`);
    assert.equal(requesterView.body.request.status, 'accepted', 'requester sees the update');
  });

  test('accepted request cannot be rejected afterwards (409)', async () => {
    const res = await ahmed.patch(`/api/requests/${requestId}`).send({ status: 'rejected' });
    assert.equal(res.status, 409);
  });

  test('owner marks the accepted session completed', async () => {
    const res = await ahmed.patch(`/api/requests/${requestId}`).send({ status: 'completed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.request.status, 'completed');
  });

  test('owner can reject a different pending request', async () => {
    const r = await sara.post(`/api/listings/${sqlListingId}/requests`).send({ message: 'Hi!' });
    const res = await ahmed.patch(`/api/requests/${r.body.request.id}`).send({ status: 'rejected' });
    assert.equal(res.status, 200);
    assert.equal(res.body.request.status, 'rejected');
  });

  test('deleting a listing removes its requests (cascade)', async () => {
    const l = await sara.post('/api/listings').send({ title: 'Temp listing', category: 'Other', description: 'Will be deleted soon.' });
    await malak.post(`/api/listings/${l.body.listing.id}/requests`).send({});
    const del = await sara.delete(`/api/listings/${l.body.listing.id}`);
    assert.equal(del.status, 204);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM requests WHERE listing_id = ?').get(l.body.listing.id).n, 0);
  });
});

describe('Persistence', () => {
  test('data and sessions survive a server restart (new app + new DB connection)', async () => {
    const cookie = (await request(app).post('/api/auth/login').send({ email: 'ahmed@test.edu', password: 'Password123' }))
      .headers['set-cookie'][0].split(';')[0];

    // "Restart": open a brand-new connection to the same file and build a new app.
    const db2 = openDatabase(dbFile);
    const app2 = createApp({ db: db2 });

    const listing = await request(app2).get(`/api/listings/${sqlListingId}`);
    assert.equal(listing.status, 200);
    assert.equal(listing.body.listing.title, 'SQL queries and joins');

    const me = await request(app2).get('/api/auth/me').set('Cookie', cookie);
    assert.equal(me.body.user.email, 'ahmed@test.edu');
    db2.close();
  });
});
