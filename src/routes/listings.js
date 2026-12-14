'use strict';
const express = require('express');
const { CATEGORIES, validateListing, collect, hasErrors } = require('../validation');
const { requireAuth } = require('../auth');

const LISTING_COLUMNS = `
  l.id, l.title, l.category, l.description, l.availability, l.contact,
  l.status, l.created_at, l.updated_at,
  l.owner_id, u.name AS owner_name`;

/** Escape LIKE wildcards so a search for "50%" is literal. */
function likePattern(text) {
  return '%' + text.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
}

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

module.exports = function listingRoutes(db) {
  const router = express.Router();

  const getListing = db.prepare(`
    SELECT ${LISTING_COLUMNS} FROM listings l JOIN users u ON u.id = l.owner_id WHERE l.id = ?`);
  const insertListing = db.prepare(`
    INSERT INTO listings (owner_id, title, category, description, availability, contact, status)
    VALUES (@owner_id, @title, @category, @description, @availability, @contact, 'active')`);
  const deleteListing = db.prepare('DELETE FROM listings WHERE id = ?');
  const myListings = db.prepare(`
    SELECT ${LISTING_COLUMNS},
      (SELECT COUNT(*) FROM requests r WHERE r.listing_id = l.id AND r.status = 'pending') AS pending_requests
    FROM listings l JOIN users u ON u.id = l.owner_id
    WHERE l.owner_id = ? ORDER BY l.created_at DESC, l.id DESC`);

  // GET /api/categories
  router.get('/categories', (_req, res) => res.json({ categories: CATEGORIES }));

  // ---- J1: Browse / discover --------------------------------------------
  // GET /api/listings?q=python&category=Programming
  router.get('/listings', (req, res) => {
    const { data, errors } = collect(req.query, {
      q: { label: 'Search' },
      category: { label: 'Category' }
    });
    if (hasErrors(errors)) return res.status(400).json({ error: 'Invalid search.', fields: errors });
    if (data.category && !CATEGORIES.includes(data.category)) {
      return res.status(400).json({ error: 'Invalid search.', fields: { category: 'Category is not allowed.' } });
    }

    const where = ["l.status = 'active'"];
    const params = {};
    if (data.q) {
      where.push("(l.title LIKE @q ESCAPE '\\' OR l.description LIKE @q ESCAPE '\\')");
      params.q = likePattern(data.q);
    }
    if (data.category) {
      where.push('l.category = @category');
      params.category = data.category;
    }
    const rows = db.prepare(`
      SELECT ${LISTING_COLUMNS} FROM listings l JOIN users u ON u.id = l.owner_id
      WHERE ${where.join(' AND ')}
      ORDER BY l.created_at DESC, l.id DESC
      LIMIT 200`).all(params);

    res.json({ count: rows.length, filters: { q: data.q || '', category: data.category || '' }, listings: rows });
  });

  // GET /api/listings/mine — the signed-in student's own listings (active + inactive)
  router.get('/listings/mine', requireAuth, (req, res) => {
    res.json({ listings: myListings.all(req.user.id) });
  });

  // GET /api/listings/:id — inactive listings are visible only to their owner
  router.get('/listings/:id', (req, res) => {
    const id = parseId(req.params.id);
    const listing = id && getListing.get(id);
    if (!listing || (listing.status !== 'active' && listing.owner_id !== req.user?.id)) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    res.json({ listing });
  });

  // ---- J2: Create / submit ----------------------------------------------
  // POST /api/listings
  router.post('/listings', requireAuth, (req, res) => {
    const { data, errors } = validateListing(req.body);
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });

    const { lastInsertRowid } = insertListing.run({ ...data, owner_id: req.user.id });
    res.status(201).location(`/api/listings/${lastInsertRowid}`).json({ listing: getListing.get(lastInsertRowid) });
  });

  // PUT /api/listings/:id — owner edits fields and/or toggles active/inactive
  router.put('/listings/:id', requireAuth, (req, res) => {
    const id = parseId(req.params.id);
    const listing = id && getListing.get(id);
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    if (listing.owner_id !== req.user.id) return res.status(403).json({ error: 'You can only edit your own listings.' });

    const { data, errors } = validateListing(req.body, { partial: true });
    if (hasErrors(errors)) return res.status(400).json({ error: 'Validation failed.', fields: errors });
    if (!Object.keys(data).length) return res.status(400).json({ error: 'Nothing to update.' });

    const sets = Object.keys(data).map((k) => `${k} = @${k}`).join(', ');
    db.prepare(`UPDATE listings SET ${sets}, updated_at = datetime('now') WHERE id = @id`).run({ ...data, id });
    res.json({ listing: getListing.get(id) });
  });

  // DELETE /api/listings/:id — owner only; its requests are removed by ON DELETE CASCADE
  router.delete('/listings/:id', requireAuth, (req, res) => {
    const id = parseId(req.params.id);
    const listing = id && getListing.get(id);
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    if (listing.owner_id !== req.user.id) return res.status(403).json({ error: 'You can only delete your own listings.' });

    deleteListing.run(id);
    res.status(204).end();
  });

  return router;
};

module.exports.parseId = parseId;
