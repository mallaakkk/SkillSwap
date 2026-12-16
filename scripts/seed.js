'use strict';
/**
 * Fills the database with demo students, listings and requests (see demo-data.js).
 * Usage:  npm run seed          (adds demo data if the users don't exist yet)
 *         npm run seed -- --reset   (wipes ALL data first)
 * Every demo account uses the password:  Password123
 */
const bcrypt = require('bcryptjs');
const { openDatabase } = require('../src/db');
const { students, listings, requests } = require('./demo-data');

const db = openDatabase();
const reset = process.argv.includes('--reset');

if (reset) {
  db.exec('DELETE FROM requests; DELETE FROM listings; DELETE FROM sessions; DELETE FROM users; DELETE FROM sqlite_sequence;');
  console.log('Database cleared.');
}

const PASSWORD = 'Password123';
const hash = bcrypt.hashSync(PASSWORD, 10);
const email = (key) => `${key}@student.test`;
const ago = (days) => `-${days} days`;

// One transaction: either all the demo data goes in, or none of it.
db.transaction(() => {
  const insertUser = db.prepare(`INSERT OR IGNORE INTO users (name, email, password_hash, bio, created_at)
    VALUES (?, ?, ?, ?, datetime('now', ?))`);
  for (const [key, name, bio, days] of students) insertUser.run(name, email(key), hash, bio, ago(days));

  if (db.prepare('SELECT COUNT(*) AS n FROM listings').get().n > 0) {
    console.log('Listings already exist, so none were added. Use --reset to start again.');
    return;
  }

  const userId = {};
  for (const [key] of students) userId[key] = db.prepare('SELECT id FROM users WHERE email = ?').get(email(key)).id;

  const listingId = {};
  const insertListing = db.prepare(`INSERT INTO listings
    (owner_id, title, category, description, availability, contact, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`);
  for (const [owner, title, category, description, availability, contact, days, status = 'active'] of listings) {
    listingId[title] = insertListing.run(userId[owner], title, category, description, availability, contact,
      status, ago(days), ago(days)).lastInsertRowid;
  }

  const insertRequest = db.prepare(`INSERT INTO requests
    (listing_id, requester_id, message, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`);
  for (const [requester, title, message, status, days] of requests) {
    insertRequest.run(listingId[title], userId[requester], message, status, ago(days), ago(days));
  }
  console.log(`Inserted ${students.length} students, ${listings.length} listings and ${requests.length} requests.`);
})();

console.log(`Demo accounts ready (password: ${PASSWORD}):`);
for (const [key] of students) console.log(`  ${email(key)}`);
db.close();
