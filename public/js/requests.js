/* J3: Review / update requests. Owners accept/reject, then mark completed. */
'use strict';

const list = document.getElementById('req-list');
const tabs = document.querySelectorAll('.tab');
let activeTab = qs('tab') === 'sent' ? 'sent' : 'received';

// Which buttons an owner sees for each status (the server enforces the same rules).
const OWNER_ACTIONS = {
  pending: [['accepted', 'Accept', 'btn-success'], ['rejected', 'Reject', 'btn-danger']],
  accepted: [['completed', 'Mark completed', 'btn-primary']]
};

function contactLine(r) {
  const email = r.role === 'owner' ? r.requester_email : r.owner_email;
  if (!email) return null;
  return el('div', { class: 'contact-box' }, 'Contact: ', el('a', { href: `mailto:${email}` }, email),
    '. Arrange the session details directly.');
}

function item(r) {
  const actions = r.role === 'owner'
    ? (OWNER_ACTIONS[r.status] || []).map(([status, label, cls]) =>
        el('button', { class: `btn ${cls} btn-sm`, type: 'button', onclick: (e) => update(r, status, e.currentTarget) }, label))
    : [];

  const who = r.role === 'owner'
    ? ['From ', el('a', { href: `/profile?id=${r.requester_id}` }, r.requester_name)]
    : ['To ', el('a', { href: `/profile?id=${r.owner_id}` }, r.owner_name)];

  return el('div', { class: 'card row-item', id: `request-${r.id}` },
    miniFlyer(r.listing_category),
    el('div', {},
      el('h3', {}, el('a', { href: `/listing?id=${r.listing_id}` }, r.listing_title), ' ', statusBadge(r.status)),
      el('div', { class: 'sub' }, ...who, ` · ${r.listing_category} · ${formatDate(r.created_at)}`),
      r.message && el('p', { class: 'msg' }, r.message),
      contactLine(r)),
    el('div', { class: 'btn-row' }, actions));
}

async function update(r, status, btn) {
  btn.disabled = true;
  try {
    // PATCH /api/requests/:id: server checks that the signed-in user owns the listing.
    await api(`/api/requests/${r.id}`, { method: 'PATCH', body: { status } });
    toast(`Request ${status}.`);
    await load();
    // The list is redrawn, so the clicked button no longer exists. Put keyboard focus on the
    // same request's next action (Mark completed after Accept), or on its title if none is left.
    const card = document.getElementById(`request-${r.id}`);
    const next = card && (card.querySelector('.btn-row button') || card.querySelector('h3 a'));
    if (next) next.focus();
  } catch (err) {
    toast(err.message, 'error');
    btn.disabled = false;
  }
}

async function load() {
  tabs.forEach((t) => {
    const on = t.dataset.tab === activeTab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
  });
  list.replaceChildren(el('p', { class: 'muted' }, 'Loading…'));
  try {
    const { requests } = await api(`/api/requests/${activeTab}`);
    list.replaceChildren(...(requests.length ? requests.map(item) : [
      el('div', { class: 'empty card' },
        el('h3', {}, activeTab === 'received' ? 'No requests received yet' : "You haven't requested any skills yet"),
        activeTab === 'sent' && el('a', { class: 'btn btn-primary', href: '/' }, 'Browse skills'))
    ]));
  } catch (err) {
    showAlert(list, err.message);
  }
}

tabs.forEach((t) => t.addEventListener('click', () => {
  activeTab = t.dataset.tab;
  history.replaceState(null, '', activeTab === 'sent' ? '?tab=sent' : '/requests');
  load();
}));

requireLogin().then(load);
