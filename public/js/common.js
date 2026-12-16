/* Shared helpers for every page. Loaded before the page-specific script. */
'use strict';

/**
 * fetch() wrapper: sends/receives JSON, includes the session cookie,
 * and throws an Error carrying {status, data} on non-2xx responses.
 */
async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data || {};
    throw err;
  }
  return data;
}

/**
 * Tiny element builder. Uses textContent, never innerHTML, so user-written
 * text (titles, descriptions, messages) can't inject HTML/script (XSS).
 *   el('a', { href: '/x', class: 'btn' }, 'Click', childNode)
 */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function initials(name) {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

/** 'Sports & Fitness' -> 'cat-sports'. Sets the paper colour (see styles.css). */
function catClass(category) {
  return 'cat-' + category.toLowerCase().split(' ')[0];
}

/** Round initials badge. The colour is picked from the name, so it stays the same everywhere. */
const AVATAR_PAPERS = ['programming', 'design', 'mathematics', 'science', 'languages', 'music', 'business', 'sports'];
function avatar(name) {
  const sum = [...(name || '')].reduce((n, c) => n + c.charCodeAt(0), 0);
  return el('span', { class: 'avatar cat-' + AVATAR_PAPERS[sum % AVATAR_PAPERS.length], 'aria-hidden': 'true' }, initials(name));
}

/** The strip of tear-off tabs under a flyer. */
function tearStrip(count = 7, text = null) {
  return el('div', { class: 'tear' + (text ? ' tear-lg' : ''), 'aria-hidden': 'true' },
    Array.from({ length: count }, () => el('span', {}, text)));
}

/** A listing as a flyer card. Used by the browse, listing and profile pages. */
function flyer(l) {
  return el('a', { class: 'flyer ' + catClass(l.category), href: `/listing?id=${l.id}` },
    el('div', { class: 'flyer-body' },
      el('span', { class: 'flyer-cat' }, l.category),
      el('h3', {}, l.title),
      el('p', {}, l.description),
      el('div', { class: 'flyer-meta' },
        l.owner_name && el('span', {}, l.owner_name),
        el('span', {}, formatDate(l.created_at)))),
    tearStrip());
}

/** Small paper swatch that starts each row on My listings and Requests. */
function miniFlyer(category) {
  return el('div', { class: 'mini ' + catClass(category), 'aria-hidden': 'true' }, tearStrip(4));
}

function formatDate(sqlDate) {
  // SQLite datetime('now') is UTC without a "Z"
  const d = new Date(sqlDate.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

let toastTimer;
function toast(message, type = 'info') {
  let t = document.getElementById('toast');
  if (!t) { t = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = message;
  t.className = 'show' + (type === 'error' ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 3200);
}

/** Shows server-side field errors ({fields:{title:'...'}}) under the matching inputs. */
function showFieldErrors(form, fields = {}) {
  form.querySelectorAll('.field').forEach((f) => {
    f.classList.remove('invalid');
    const e = f.querySelector('.field-error');
    if (e) e.textContent = '';
  });
  for (const [name, msg] of Object.entries(fields)) {
    const input = form.elements[name];
    const field = input && input.closest('.field');
    if (!field) continue;
    field.classList.add('invalid');
    let e = field.querySelector('.field-error');
    if (!e) { e = el('div', { class: 'field-error' }); field.append(e); }
    e.textContent = msg;
  }
}

function showAlert(container, message, type = 'error') {
  container.replaceChildren(el('div', { class: `alert alert-${type}`, role: 'alert' }, message));
}

/** Live "n / max" counter under a textarea or input. */
function attachCounter(input) {
  const out = input.closest('.field')?.querySelector('[data-counter]');
  if (!out) return;
  const max = input.getAttribute('maxlength');
  const update = () => { out.textContent = `${input.value.length} / ${max}`; };
  input.addEventListener('input', update);
  update();
}

function statusBadge(status) {
  return el('span', { class: `status status-${status}` }, status);
}

/* ---------- Session + header ---------- */
let currentUser = null;
const sessionReady = api('/api/auth/me').then((d) => { currentUser = d.user; return currentUser; }).catch(() => null);

/** Redirect to sign-in if not signed in; resolves with the user otherwise. */
async function requireLogin() {
  const user = await sessionReady;
  if (!user) {
    location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search);
    return new Promise(() => {}); // never resolves; page is navigating away
  }
  return user;
}

async function renderHeader() {
  const user = await sessionReady;
  const path = location.pathname.replace(/\.html$/, '');
  const link = (href, text, extra) =>
    el('a', { href, class: (path === href || (href === '/' && path === '/index')) ? 'active' : null }, text, extra);

  const links = [link('/', 'Browse skills')];
  const userBox = [];
  if (user) {
    let pending = null;
    try {
      const r = await api('/api/requests/received');
      const n = r.requests.filter((x) => x.status === 'pending').length;
      if (n) pending = el('span', { class: 'badge-count', title: `${n} pending` }, n);
    } catch { /* header badge is optional */ }
    links.push(link('/my-listings', 'My listings'), link('/requests', 'Requests', pending));
    userBox.push(
      el('a', { href: '/profile', class: 'who' }, avatar(user.name), user.name.split(' ')[0]),
      el('a', { href: '#', onclick: async (e) => { e.preventDefault(); await api('/api/auth/logout', { method: 'POST' }); location.href = '/'; } }, 'Sign out')
    );
  } else {
    userBox.push(el('a', { href: '/login' }, 'Sign in'), el('a', { href: '/register', class: 'btn btn-primary btn-sm' }, 'Join'));
  }

  const header = el('header', { class: 'site-header' },
    el('nav', { class: 'nav' },
      el('a', { href: '/', class: 'brand' }, el('img', { class: 'brand-mark', src: '/logo.svg', alt: '', width: '42', height: '42' }), 'SkillSwap'),
      el('div', { class: 'nav-links' }, links),
      el('div', { class: 'nav-user' }, userBox)));
  document.body.prepend(header);
  document.body.append(el('footer', { class: 'site-footer' }, el('div', {},
    el('img', { src: '/logo.svg', alt: '', width: '30', height: '30' }),
    'SkillSwap, a student peer-to-peer skills exchange.')));
}

renderHeader();
