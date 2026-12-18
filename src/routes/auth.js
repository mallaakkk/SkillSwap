'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { validateRegistration, collect, hasErrors, PASSWORD_MAX_BYTES } = require('../validation');
const { setSessionCookie, clearSessionCookie, requireAuth } = require('../auth');

module.exports = function authRoutes(db, sessions, { secureCookies }) {
  const router = express.Router();

  const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const insertUser = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
  const publicUser = db.prepare('SELECT id, name, email, bio, created_at FROM users WHERE id = ?');

  // POST /api/auth/register
  router.post('/register', (req, res) => {
    const { data, errors } = validateRegistration(req.body);
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });

    if (findByEmail.get(data.email)) {
      return res.status(409).json({ error: 'An account with this email already exists.', fields: { email: 'Email already registered.' } });
    }
    const hash = bcrypt.hashSync(data.password, 10);
    const { lastInsertRowid } = insertUser.run(data.name, data.email, hash);

    const token = sessions.create(lastInsertRowid);
    setSessionCookie(res, token, secureCookies);
    res.status(201).json({ user: publicUser.get(lastInsertRowid) });
  });

  // POST /api/auth/login
  router.post('/login', (req, res) => {
    const { data, errors } = collect(req.body, {
      email: { required: true, label: 'Email' },
      password: { required: true, label: 'Password' }
    });
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });

    const user = findByEmail.get(data.email.toLowerCase());
    // Same message for "no such user" and "wrong password" so emails can't be probed.
    // A password over 72 bytes can never be correct (registration refuses one), and
    // bcrypt would only compare its first 72 bytes, so it is rejected before the check.
    const tooLong = Buffer.byteLength(data.password, 'utf8') > PASSWORD_MAX_BYTES;
    if (!user || tooLong || !bcrypt.compareSync(data.password, user.password_hash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }
    const token = sessions.create(user.id);
    setSessionCookie(res, token, secureCookies);
    res.json({ user: publicUser.get(user.id) });
  });

  // POST /api/auth/logout
  router.post('/logout', (req, res) => {
    sessions.destroy(req.sessionToken);
    clearSessionCookie(res);
    res.status(204).end();
  });

  // GET /api/auth/me: who is signed in (null if nobody)
  router.get('/me', (req, res) => {
    res.json({ user: req.user });
  });

  // PATCH /api/auth/me: update own profile (name, bio)
  router.patch('/me', requireAuth, (req, res) => {
    const specs = {};
    if (req.body && 'name' in req.body) specs.name = { required: true, label: 'Name' };
    if (req.body && 'bio' in req.body) specs.bio = { label: 'Bio' };
    if (!Object.keys(specs).length) return res.status(400).json({ error: 'Nothing to update.' });

    const { data, errors } = collect(req.body, specs);
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });

    const sets = Object.keys(data).map((k) => `${k} = @${k}`).join(', ');
    db.prepare(`UPDATE users SET ${sets} WHERE id = @id`).run({ ...data, id: req.user.id });
    res.json({ user: publicUser.get(req.user.id) });
  });

  return router;
};
