/* Public profile (?id=N) or the signed-in student's own editable profile (no id). */
'use strict';

const content = document.getElementById('content');

function listingGrid(listings) {
  if (!listings.length) return el('p', { class: 'muted' }, 'No active listings.');
  return el('div', { class: 'grid' }, listings.map((l) =>
    el('a', { class: 'card listing-card', href: `/listing?id=${l.id}` },
      el('span', { class: 'pill' }, l.category), el('h3', {}, l.title), el('p', {}, l.description))));
}

function editForm(user) {
  const alertBox = el('div');
  const form = el('form', { novalidate: true },
    el('div', { class: 'field' }, el('label', { for: 'name' }, 'Full name'),
      el('input', { id: 'name', name: 'name', value: user.name, maxlength: '60', required: true })),
    el('div', { class: 'field' }, el('label', { for: 'bio' }, 'Short bio'),
      (() => { const t = el('textarea', { id: 'bio', name: 'bio', maxlength: '300' }); t.value = user.bio; return t; })(),
      el('div', { class: 'hint' }, el('span', {}, 'Shown on your public profile'), el('span', { dataset: { counter: '' } }))),
    el('button', { class: 'btn btn-primary', type: 'submit' }, 'Save profile'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/auth/me', { method: 'PATCH', body: Object.fromEntries(new FormData(form)) });
      showFieldErrors(form, {});
      showAlert(alertBox, 'Profile saved.', 'success');
    } catch (err) {
      showFieldErrors(form, err.data.fields);
      showAlert(alertBox, err.message);
    }
  });
  setTimeout(() => attachCounter(form.elements.bio));
  return el('section', { class: 'card' }, el('h2', {}, 'Edit profile'), el('p', { class: 'muted' }, user.email), alertBox, form);
}

(async () => {
  const id = qs('id');
  const me = id ? await sessionReady : await requireLogin();
  const targetId = id || me.id;
  try {
    const { user, listings } = await api('/api/users/' + encodeURIComponent(targetId));
    const isMe = me && me.id === user.id;
    document.title = user.name + ' · SkillSwap';
    const header = el('div', { class: 'page-head' },
      el('div', {}, el('h1', {}, el('span', { class: 'avatar' }, initials(user.name)), user.name),
        el('p', { class: 'muted m0' }, user.bio || 'No bio yet.'),
        el('p', { class: 'muted m0' }, 'Member since ' + formatDate(user.created_at))));
    content.replaceChildren(header,
      isMe ? el('div', { class: 'two-col' }, editForm(me), el('section', {}, el('h2', {}, 'Your active listings'), listingGrid(listings)))
           : el('section', {}, el('h2', {}, 'Skills offered'), listingGrid(listings)));
  } catch (err) {
    content.replaceChildren(el('div', { class: 'empty card' }, el('div', { class: 'icon' }, '👤'), el('h3', {}, 'Profile not found')));
  }
})();
