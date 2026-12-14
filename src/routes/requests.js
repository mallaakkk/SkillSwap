'use strict';
const express = require('express');
const { collect, hasErrors } = require('../validation');
const { requireAuth } = require('../auth');
const { parseId } = require('./listings');

/**
 * Allowed status changes for J3, and WHO may make each one.
 * Anything not listed here is rejected with 409 Conflict.
 *
 *   pending  --(owner)--> accepted | rejected
 *   accepted --(owner)--> completed
 */
const TRANSITIONS = {
  accepted:  { from: 'pending',  by: 'owner' },
  rejected:  { from: 'pending',  by: 'owner' },
  completed: { from: 'accepted', by: 'owner' }
};

const REQUEST_SELECT = `
  SELECT r.id, r.status, r.message, r.created_at, r.updated_at,
         r.listing_id, l.title AS listing_title, l.category AS listing_category,
         l.owner_id, o.name AS owner_name, o.email AS owner_email,
         r.requester_id, q.name AS requester_name, q.email AS requester_email
  FROM requests r
  JOIN listings l ON l.id = r.listing_id
  JOIN users o ON o.id = l.owner_id
  JOIN users q ON q.id = r.requester_id`;

/**
 * Emails are only revealed to the other party once a request is accepted,
 * so students can arrange the session outside the app.
 */
function present(row, viewerId) {
  const shareContact = row.status === 'accepted' || row.status === 'completed';
  const out = { ...row, role: row.owner_id === viewerId ? 'owner' : 'requester' };
  if (!shareContact) {
    delete out.owner_email;
    delete out.requester_email;
  }
  return out;
}

module.exports = function requestRoutes(db) {
  const router = express.Router();

  const getListing = db.prepare('SELECT id, owner_id, status FROM listings WHERE id = ?');
  const openRequest = db.prepare(`
    SELECT id FROM requests WHERE listing_id = ? AND requester_id = ? AND status IN ('pending','accepted')`);
  const insertRequest = db.prepare('INSERT INTO requests (listing_id, requester_id, message) VALUES (?, ?, ?)');
  const getRequest = db.prepare(`${REQUEST_SELECT} WHERE r.id = ?`);
  const received = db.prepare(`${REQUEST_SELECT} WHERE l.owner_id = ? ORDER BY r.created_at DESC, r.id DESC`);
  const sent = db.prepare(`${REQUEST_SELECT} WHERE r.requester_id = ? ORDER BY r.created_at DESC, r.id DESC`);
  const updateStatus = db.prepare(`
    UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ? AND status = ?`);

  // POST /api/listings/:id/requests — ask to learn a skill
  router.post('/listings/:id/requests', requireAuth, (req, res) => {
    const listingId = parseId(req.params.id);
    const listing = listingId && getListing.get(listingId);
    if (!listing || listing.status !== 'active') return res.status(404).json({ error: 'Listing not found.' });
    if (listing.owner_id === req.user.id) {
      return res.status(400).json({ error: 'You cannot request your own listing.' });
    }
    if (openRequest.get(listingId, req.user.id)) {
      return res.status(409).json({ error: 'You already have an open request for this listing.' });
    }
    const { data, errors } = collect(req.body, { message: { label: 'Message' } });
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });

    const { lastInsertRowid } = insertRequest.run(listingId, req.user.id, data.message);
    res.status(201).json({ request: present(getRequest.get(lastInsertRowid), req.user.id) });
  });

  // GET /api/requests/received — requests on listings I own
  router.get('/requests/received', requireAuth, (req, res) => {
    res.json({ requests: received.all(req.user.id).map((r) => present(r, req.user.id)) });
  });

  // GET /api/requests/sent — requests I made
  router.get('/requests/sent', requireAuth, (req, res) => {
    res.json({ requests: sent.all(req.user.id).map((r) => present(r, req.user.id)) });
  });

  // GET /api/requests/:id — participants only
  router.get('/requests/:id', requireAuth, (req, res) => {
    const id = parseId(req.params.id);
    const row = id && getRequest.get(id);
    if (!row) return res.status(404).json({ error: 'Request not found.' });
    if (row.owner_id !== req.user.id && row.requester_id !== req.user.id) {
      return res.status(403).json({ error: 'You are not a participant in this request.' });
    }
    res.json({ request: present(row, req.user.id) });
  });

  // ---- J3: Review / update ----------------------------------------------
  // PATCH /api/requests/:id   body: { "status": "accepted" | "rejected" | "completed" }
  router.patch('/requests/:id', requireAuth, (req, res) => {
    const id = parseId(req.params.id);
    const row = id && getRequest.get(id);
    if (!row) return res.status(404).json({ error: 'Request not found.' });

    const next = req.body && req.body.status;
    const rule = TRANSITIONS[next];
    if (!rule) {
      return res.status(400).json({ error: 'Status must be one of: accepted, rejected, completed.' });
    }

    // Authorization: identity comes from the session cookie, never from the request body.
    const isOwner = row.owner_id === req.user.id;
    if (rule.by === 'owner' && !isOwner) {
      return res.status(403).json({ error: 'Only the owner of this listing can change this request.' });
    }

    if (row.status !== rule.from) {
      return res.status(409).json({
        error: `Cannot change a request from "${row.status}" to "${next}".`,
        current_status: row.status
      });
    }

    // "AND status = ?" makes the update atomic: if two tabs race, only one wins.
    const { changes } = updateStatus.run(next, id, rule.from);
    if (changes === 0) return res.status(409).json({ error: 'The request was changed by someone else. Reload and try again.' });

    res.json({ request: present(getRequest.get(id), req.user.id) });
  });

  return router;
};

module.exports.TRANSITIONS = TRANSITIONS;
