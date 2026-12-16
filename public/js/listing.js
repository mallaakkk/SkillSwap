/* Listing detail + "Request to learn" form. */
'use strict';

const content = document.getElementById('content');

function requestPanel(listing, user, existing) {
  const panel = el('aside', { class: 'card' });

  if (!user) {
    panel.append(el('h3', {}, 'Want to learn this?'),
      el('p', { class: 'muted' }, 'Sign in to send a request to ' + listing.owner_name + '.'),
      el('a', { class: 'btn btn-primary w-full', href: '/login?next=' + encodeURIComponent(location.pathname + location.search) }, 'Sign in to request'));
    return panel;
  }
  if (user.id === listing.owner_id) {
    panel.append(el('h3', {}, 'This is your listing'),
      el('p', { class: 'muted' }, 'Manage it and review requests from your dashboard.'),
      el('div', { class: 'btn-row' },
        el('a', { class: 'btn btn-primary', href: '/my-listings' }, 'My listings'),
        el('a', { class: 'btn btn-ghost', href: '/requests' }, 'Requests')));
    return panel;
  }
  if (existing) {
    panel.append(el('h3', {}, 'Request sent'),
      el('p', {}, 'Status: ', statusBadge(existing.status)),
      el('a', { class: 'btn btn-ghost', href: '/requests?tab=sent' }, 'View my requests'));
    return panel;
  }

  const alertBox = el('div');
  const textarea = el('textarea', { id: 'message', name: 'message', maxlength: '500', placeholder: 'Introduce yourself and say what you want to learn (optional).' });
  const form = el('form', { novalidate: true },
    el('div', { class: 'field' }, el('label', { for: 'message' }, 'Message to ' + listing.owner_name.split(' ')[0]), textarea,
      el('div', { class: 'hint' }, el('span', {}, 'Optional'), el('span', { dataset: { counter: '' } }))),
    el('button', { class: 'btn btn-primary w-full', type: 'submit' }, 'Request to learn'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const { request } = await api(`/api/listings/${listing.id}/requests`, { method: 'POST', body: { message: textarea.value } });
      toast('Request sent!');
      document.querySelector('.tear-lg span:nth-child(5)')?.classList.add('torn', 'tearing');
      panel.replaceWith(requestPanel(listing, user, request));
    } catch (err) {
      showFieldErrors(form, err.data.fields);
      showAlert(alertBox, err.message);
      btn.disabled = false;
    }
  });

  panel.append(el('h3', {}, 'Want to learn this?'), alertBox, form);
  setTimeout(() => attachCounter(textarea));
  return panel;
}

/** Up to four other listings in the same category. Optional, so errors are ignored. */
async function loadMore(listing) {
  try {
    const { listings } = await api('/api/listings?' + new URLSearchParams({ category: listing.category }));
    const others = listings.filter((l) => l.id !== listing.id).slice(0, 4);
    if (others.length) {
      content.append(el('section', { class: 'more' },
        el('h2', {}, `More in ${listing.category}`), el('div', { class: 'grid' }, others.map(flyer))));
    }
  } catch { /* the listing itself is already shown */ }
}

(async () => {
  const id = qs('id');
  try {
    const [{ listing }, user] = await Promise.all([api('/api/listings/' + encodeURIComponent(id)), sessionReady]);
    document.title = listing.title + ' · SkillSwap';

    let existing = null;
    if (user && user.id !== listing.owner_id) {
      const { requests } = await api('/api/requests/sent');
      existing = requests.find((r) => r.listing_id === listing.id && ['pending', 'accepted'].includes(r.status)) || null;
    }

    const facts = el('dl', { class: 'facts' },
      el('dt', {}, 'Taught by'), el('dd', {}, el('a', { href: `/profile?id=${listing.owner_id}` }, listing.owner_name)),
      el('dt', {}, 'Category'), el('dd', {}, listing.category),
      listing.availability && [el('dt', {}, 'Availability'), el('dd', {}, listing.availability)],
      listing.contact && [el('dt', {}, 'Contact'), el('dd', {}, listing.contact)],
      el('dt', {}, 'Posted'), el('dd', {}, formatDate(listing.created_at)));

    content.replaceChildren(el('div', { class: 'detail' },
      el('article', { class: 'flyer ' + catClass(listing.category) },
        el('div', { class: 'flyer-body' },
          listing.status !== 'active' && el('div', {}, statusBadge(listing.status)),
          el('h1', {}, listing.title),
          el('p', { class: 'detail-body' }, listing.description),
          facts),
        tearStrip(9, listing.owner_name.split(' ')[0])),
      requestPanel(listing, user, existing)));
    // A tab is already gone if this student has an open request.
    if (existing) content.querySelector('.tear-lg span:nth-child(5)').classList.add('torn');
    loadMore(listing);
  } catch (err) {
    content.replaceChildren(el('div', { class: 'empty card' },
      el('h3', {}, err.status === 404 ? 'Listing not found' : 'Could not load listing'),
      el('p', {}, err.status === 404 ? 'It may have been removed or deactivated.' : err.message),
      el('a', { class: 'btn btn-primary', href: '/' }, 'Browse skills')));
  }
})();
