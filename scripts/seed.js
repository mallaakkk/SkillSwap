'use strict';
/**
 * Fills the database with demo students, listings and requests.
 * Usage:  npm run seed          (adds demo data if the users don't exist yet)
 *         npm run seed -- --reset   (wipes ALL data first)
 * Every demo account uses the password:  Password123
 */
const bcrypt = require('bcryptjs');
const { openDatabase } = require('../src/db');

const db = openDatabase();
const reset = process.argv.includes('--reset');

if (reset) {
  db.exec('DELETE FROM requests; DELETE FROM listings; DELETE FROM sessions; DELETE FROM users; DELETE FROM sqlite_sequence;');
  console.log('Database cleared.');
}

const PASSWORD = 'Password123';
const hash = bcrypt.hashSync(PASSWORD, 10);

const students = [
  { name: 'Malak Emad', email: 'malak@student.test', bio: 'CS student. Happy to help with web dev and UI design.' },
  { name: 'Ahmed Elsayed', email: 'ahmed@student.test', bio: 'Computer engineering. SQL, Excel and MATLAB.' },
  { name: 'Sara Hassan', email: 'sara@student.test', bio: 'Languages and writing tutor.' },
  { name: 'Omar Khaled', email: 'omar@student.test', bio: 'Guitar player and calculus fan.' }
];

const listings = [
  ['malak@student.test', 'Intro to HTML & CSS', 'Programming', 'Build your first responsive web page from scratch. We cover semantic HTML, Flexbox and Grid.', 'Weekdays after 4pm', 'Discord: malak.dev'],
  ['malak@student.test', 'Figma for beginners', 'Design', 'Learn frames, auto-layout and components so you can prototype an app screen in one session.', 'Weekends', ''],
  ['ahmed@student.test', 'SQL queries and joins', 'Programming', 'From SELECT basics to JOINs, GROUP BY and subqueries using real datasets.', 'Sun–Thu evenings', ''],
  ['ahmed@student.test', 'MATLAB for engineering labs', 'Mathematics', 'Matrices, plotting and scripting for lab reports. Bring your own assignment.', 'Flexible', ''],
  ['ahmed@student.test', 'Excel pivot tables and charts', 'Business', 'Clean data, build pivot tables and dashboards for reports and projects.', 'Online only', ''],
  ['sara@student.test', 'Conversational French', 'Languages', 'Practice everyday French conversation. Beginners and intermediate welcome.', 'Mon/Wed 6pm', ''],
  ['sara@student.test', 'Academic essay structure', 'Writing', 'Thesis statements, paragraph flow and referencing for university essays.', '', ''],
  ['omar@student.test', 'Acoustic guitar basics', 'Music', 'Chords, strumming patterns and your first three songs.', 'Evenings', 'Instagram: @omar.strings'],
  ['omar@student.test', 'Calculus I problem solving', 'Mathematics', 'Limits, derivatives and integrals with lots of practice problems before midterms.', 'Before exams', '']
];

const userId = {};
const insertUser = db.prepare('INSERT OR IGNORE INTO users (name, email, password_hash, bio) VALUES (?, ?, ?, ?)');
for (const s of students) insertUser.run(s.name, s.email, hash, s.bio);
for (const row of db.prepare('SELECT id, email FROM users').all()) userId[row.email] = row.id;

const hasListings = db.prepare('SELECT COUNT(*) AS n FROM listings').get().n > 0;
if (!hasListings) {
  const insertListing = db.prepare(`INSERT INTO listings (owner_id, title, category, description, availability, contact)
    VALUES (?, ?, ?, ?, ?, ?)`);
  for (const [email, ...rest] of listings) insertListing.run(userId[email], ...rest);

  // A few requests so the Requests page has something on first run
  const lid = (title) => db.prepare('SELECT id FROM listings WHERE title = ?').get(title).id;
  const insertReq = db.prepare('INSERT INTO requests (listing_id, requester_id, message, status) VALUES (?, ?, ?, ?)');
  insertReq.run(lid('SQL queries and joins'), userId['malak@student.test'], 'I need JOINs for my database project.', 'pending');
  insertReq.run(lid('Conversational French'), userId['ahmed@student.test'], 'Complete beginner, keen to start.', 'accepted');
  insertReq.run(lid('Intro to HTML & CSS'), userId['omar@student.test'], 'Want to build a page for my band.', 'pending');
  console.log(`Inserted ${listings.length} listings and 3 requests.`);
}

console.log(`Demo accounts ready (password: ${PASSWORD}):`);
for (const s of students) console.log(`  ${s.email}`);
db.close();
