/* Shared submit logic for the sign-in and register forms. */
'use strict';

function safeNext() {
  // Only allow same-site relative paths, so ?next= can't redirect off-site.
  const next = qs('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

function wireAuthForm(formId, endpoint) {
  const form = document.getElementById(formId);
  const alertBox = document.getElementById('alert');

  sessionReady.then((u) => { if (u) location.replace(safeNext()); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.replaceChildren();
    const body = Object.fromEntries(new FormData(form));
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      await api(endpoint, { method: 'POST', body });
      location.href = safeNext();
    } catch (err) {
      showFieldErrors(form, err.data.fields);
      showAlert(alertBox, err.message);
      btn.disabled = false;
    }
  });
}
