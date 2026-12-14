/* J2 — Create / edit / delete the signed-in student's own listings. */
'use strict';

const form = document.getElementById('listing-form');
const formTitle = document.getElementById('form-title');
const formAlert = document.getElementById('form-alert');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-edit');
const list = document.getElementById('my-list');
const listAlert = document.getElementById('list-alert');

let editingId = null;

/**
 * Browser-side checks give instant feedback, but they are only a convenience:
 * the server repeats every check and is the real gatekeeper.
 */
function clientValidate(data) {
  const errors = {};
  if (!data.title.trim()) errors.title = 'Title is required.';
  else if (data.title.trim().length < 3) errors.title = 'Title must be at least 3 characters.';
  if (!data.category) errors.category = 'Category is required.';
  if (!data.description.trim()) errors.description = 'Description is required.';
  else if (data.description.trim().length < 10) errors.description = 'Description must be at least 10 characters.';
  return errors;
}

function resetForm() {
  editingId = null;
  form.reset();
  showFieldErrors(form, {});
  formTitle.textContent = 'Publish a new skill';
  submitBtn.textContent = 'Publish listing';
  cancelBtn.classList.add('hidden');
  form.querySelectorAll('input, textarea').forEach((i) => i.dispatchEvent(new Event('input')));
}

function startEdit(l) {
  editingId = l.id;
  for (const f of ['title', 'category', 'description', 'availability', 'contact']) form.elements[f].value = l[f];
  showFieldErrors(form, {});
  formAlert.replaceChildren();
  formTitle.textContent = 'Edit listing';
  submitBtn.textContent = 'Save changes';
  cancelBtn.classList.remove('hidden');
  form.querySelectorAll('input, textarea').forEach((i) => i.dispatchEvent(new Event('input')));
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  form.elements.title.focus();
}

function row(l, highlight) {
  const toggle = el('button', {
    class: 'btn btn-ghost btn-sm', type: 'button',
    onclick: async () => {
      try {
        await api(`/api/listings/${l.id}`, { method: 'PUT', body: { status: l.status === 'active' ? 'inactive' : 'active' } });
        toast(l.status === 'active' ? 'Listing hidden from search.' : 'Listing is live again.');
        loadList();
      } catch (err) { toast(err.message, 'error'); }
    }
  }, l.status === 'active' ? 'Deactivate' : 'Activate');

  const del = el('button', {
    class: 'btn btn-danger btn-sm', type: 'button',
    onclick: async () => {
      if (!confirm(`Delete “${l.title}”? Requests for it will be removed too.`)) return;
      try {
        await api(`/api/listings/${l.id}`, { method: 'DELETE' });
        toast('Listing deleted.');
        if (editingId === l.id) resetForm();
        loadList();
      } catch (err) { toast(err.message, 'error'); }
    }
  }, 'Delete');

  const item = el('div', { class: 'card row-item', id: `listing-${l.id}` },
    el('div', {},
      el('h3', {}, el('a', { href: `/listing?id=${l.id}` }, l.title), ' ', statusBadge(l.status)),
      el('div', { class: 'sub' }, `${l.category} · posted ${formatDate(l.created_at)}`,
        l.pending_requests ? [' · ', el('a', { href: '/requests' }, `${l.pending_requests} pending request${l.pending_requests > 1 ? 's' : ''}`)] : '')),
    el('div', { class: 'btn-row' },
      el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => startEdit(l) }, 'Edit'), toggle, del));
  if (highlight) item.classList.add('listing-card'); // accent border on the new one
  return item;
}

async function loadList(highlightId) {
  try {
    const { listings } = await api('/api/listings/mine');
    list.replaceChildren(...(listings.length
      ? listings.map((l) => row(l, l.id === highlightId))
      : [el('div', { class: 'empty card' }, el('div', { class: 'icon' }, '✏️'), el('h3', {}, 'No listings yet'),
          el('p', {}, 'Use the form to publish your first skill.'))]));
  } catch (err) {
    showAlert(listAlert, err.message);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formAlert.replaceChildren();
  const data = Object.fromEntries(new FormData(form));
  delete data.id;

  const errors = clientValidate(data);
  if (Object.keys(errors).length) { showFieldErrors(form, errors); return; }

  submitBtn.disabled = true;
  try {
    const wasEditing = editingId;
    const { listing } = await api(wasEditing ? `/api/listings/${wasEditing}` : '/api/listings',
      { method: wasEditing ? 'PUT' : 'POST', body: data });
    resetForm();
    showAlert(formAlert, wasEditing ? `Saved changes to “${listing.title}”.` : `“${listing.title}” is now live in Browse skills.`, 'success');
    await loadList(listing.id);
  } catch (err) {
    showFieldErrors(form, err.data.fields);
    showAlert(formAlert, err.message);
  } finally {
    submitBtn.disabled = false;
  }
});

cancelBtn.addEventListener('click', () => { resetForm(); formAlert.replaceChildren(); });

(async () => {
  await requireLogin();
  const { categories } = await api('/api/categories');
  form.elements.category.append(...categories.map((c) => el('option', { value: c }, c)));
  form.querySelectorAll('[maxlength]').forEach(attachCounter);
  loadList();
})();
