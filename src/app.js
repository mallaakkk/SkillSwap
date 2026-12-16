'use strict';
const path = require('path');
const express = require('express');
const { openDatabase } = require('./db');
const { createSessionStore, loadUser } = require('./auth');
const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const requestRoutes = require('./routes/requests');
const { parseId } = require('./routes/listings');

/**
 * Builds the Express app. Takes an optional db so tests can use a temp file.
 */
function createApp({ db = openDatabase(), secureCookies = process.env.NODE_ENV === 'production' } = {}) {
  const app = express();
  const sessions = createSessionStore(db);

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    // Basic hardening headers. All JS/CSS is in /public files, so no inline scripts are allowed.
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin'
    });
    next();
  });

  app.use(express.json({ limit: '20kb' }));
  app.use(loadUser(sessions));

  app.use('/api/auth', authRoutes(db, sessions, { secureCookies }));
  app.use('/api', listingRoutes(db));
  app.use('/api', requestRoutes(db));

  // Public profile: name, bio, and active listings
  const getUser = db.prepare('SELECT id, name, bio, created_at FROM users WHERE id = ?');
  const userListings = db.prepare(`
    SELECT id, title, category, description, created_at FROM listings
    WHERE owner_id = ? AND status = 'active' ORDER BY created_at DESC, id DESC`);
  app.get('/api/users/:id', (req, res) => {
    const id = parseId(req.params.id);
    const user = id && getUser.get(id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user, listings: userListings.all(id) });
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  // Unknown API routes -> JSON 404 (not the HTML page)
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, { extensions: ['html'] }));
  app.use((_req, res) => res.status(404).sendFile(path.join(publicDir, '404.html')));

  // Central error handler: malformed JSON -> 400, everything else -> 500 without leaking internals.
  // Express only treats a function as an error handler if it has all four parameters.
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  app.locals.db = db;
  return app;
}

module.exports = { createApp };
