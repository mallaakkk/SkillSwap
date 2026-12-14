'use strict';
const crypto = require('crypto');

const COOKIE_NAME = 'sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

/**
 * Sessions are stored in SQLite (not in memory) so a signed-in user stays
 * signed in across server restarts. The cookie only carries a random token.
 */
function createSessionStore(db) {
  const insert = db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)');
  const find = db.prepare(`
    SELECT u.id, u.name, u.email, u.bio, u.created_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?`);
  const remove = db.prepare('DELETE FROM sessions WHERE token = ?');
  const purge = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  return {
    create(userId) {
      purge.run(Date.now());
      const token = crypto.randomBytes(32).toString('hex');
      insert.run(token, userId, Date.now() + SESSION_TTL_MS);
      return token;
    },
    lookup(token) {
      return token ? find.get(token, Date.now()) : undefined;
    },
    destroy(token) {
      if (token) remove.run(token);
    }
  };
}

function setSessionCookie(res, token, secure) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,          // not readable from JavaScript
    sameSite: 'lax',         // not sent on cross-site POST/PATCH (CSRF mitigation)
    secure,                  // HTTPS-only in production
    maxAge: SESSION_TTL_MS,
    path: '/'
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

/** Attaches req.user (or null) on every request. */
function loadUser(sessions) {
  return (req, _res, next) => {
    const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
    req.sessionToken = token;
    req.user = sessions.lookup(token) || null;
    next();
  };
}

/** Blocks the route with 401 if nobody is signed in. */
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'You must be signed in.' });
  next();
}

module.exports = {
  createSessionStore, setSessionCookie, clearSessionCookie,
  loadUser, requireAuth, COOKIE_NAME
};
