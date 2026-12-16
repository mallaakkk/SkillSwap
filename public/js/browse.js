/* J1 — Browse / discover. Search + category filter, kept in the URL (?q=&category=). */
'use strict';

const form = document.getElementById('search-form');
const qInput = document.getElementById('q');
const catSelect = document.getElementById('category');
const chips = document.getElementById('chips');
const results = document.getElementById('results');
const title = document.getElementById('results-title');
const count = document.getElementById('results-count');
const clearBtn = document.getElementById('clear');
const pinned = document.getElementById('pinned');

/** Pins the newest listing from three different categories to the board. */
function renderPinned(listings) {
  const seen = new Set();
  const picks = listings.filter((l) => !seen.has(l.category) && seen.add(l.category)).slice(0, 3);
  pinned.replaceChildren(...picks.map(flyer));
}

function emptyState(filters) {
  const what = [filters.q && `“${filters.q}”`, filters.category].filter(Boolean).join(' in ');
  return el('div', { class: 'empty card' },
    el('h3', {}, what ? `No skills match ${what}` : 'No skills listed yet'),
    el('p', {}, what ? 'Try a different word or another category.' : 'Be the first to share something you can teach.'),
    el('a', { class: 'btn btn-primary', href: '/my-listings' }, 'Offer a skill'));
}

function renderChips(categories, active) {
  const make = (value, label) => el('button', {
    type: 'button', class: 'chip' + (value ? ' ' + catClass(value) : '') + (value === active ? ' active' : ''),
    'aria-pressed': String(value === active),
    onclick: () => { catSelect.value = value; search(); }
  }, label);
  chips.replaceChildren(make('', 'All'), ...categories.map((c) => make(c, c)));
}

let categories = [];

async function load() {
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  qInput.value = q;
  catSelect.value = category;
  renderChips(categories, category);
  clearBtn.classList.toggle('hidden', !q && !category);
  document.body.classList.toggle('searching', Boolean(q || category));

  results.replaceChildren(el('p', { class: 'muted' }, 'Loading…'));
  try {
    // The server returns only ACTIVE listings that match.
    const data = await api('/api/listings?' + new URLSearchParams({ q, category }));
    title.textContent = q || category ? 'Search results' : 'All skills';
    count.textContent = `${data.count} listing${data.count === 1 ? '' : 's'}`;
    if (!q && !category) renderPinned(data.listings);
    results.classList.toggle('grid', data.count > 0);
    results.replaceChildren(...(data.count ? data.listings.map(flyer) : [emptyState(data.filters)]));
  } catch (err) {
    results.replaceChildren(el('div', { class: 'alert alert-error' }, err.message));
  }
}

function search() {
  const params = new URLSearchParams();
  if (qInput.value.trim()) params.set('q', qInput.value.trim());
  if (catSelect.value) params.set('category', catSelect.value);
  const url = '/' + (params.toString() ? '?' + params : '');
  history.pushState(null, '', url);
  load();
}

form.addEventListener('submit', (e) => { e.preventDefault(); search(); });
catSelect.addEventListener('change', search);
clearBtn.addEventListener('click', () => { qInput.value = ''; catSelect.value = ''; search(); });
window.addEventListener('popstate', load);

(async () => {
  categories = (await api('/api/categories')).categories;
  catSelect.append(...categories.map((c) => el('option', { value: c }, c)));
  load();
})();
