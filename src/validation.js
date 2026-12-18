'use strict';

// Allowed categories and field length limits for the whole API.
// The front end fetches categories from GET /api/categories so both sides use the same list.
const CATEGORIES = [
  'Programming', 'Design', 'Mathematics', 'Science', 'Languages',
  'Music', 'Business', 'Writing', 'Sports & Fitness', 'Other'
];

const LIMITS = {
  name:         { min: 2,  max: 60 },
  email:        { min: 5,  max: 254 },
  password:     { min: 8,  max: 128 },
  bio:          { min: 0,  max: 300 },
  title:        { min: 3,  max: 80 },
  category:     { min: 1,  max: 40 },   // real check is the CATEGORIES allow-list
  description:  { min: 10, max: 1000 },
  availability: { min: 0,  max: 200 },
  contact:      { min: 0,  max: 200 },
  message:      { min: 0,  max: 500 },
  q:            { min: 0,  max: 80 }    // search text on GET /api/listings
};

// bcrypt only uses the first 72 bytes of a password and ignores the rest, so a longer
// password would be cut short without the student knowing. Accented or Arabic letters
// take 2 bytes each in UTF-8, so the limit is checked in bytes, not characters.
const PASSWORD_MAX_BYTES = 72;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates one string field. Returns { value, error }.
 * - Non-strings are rejected (a JSON body can also contain numbers, arrays and objects).
 * - Whitespace is trimmed BEFORE the length check, so "   " counts as blank.
 */
function checkString(body, field, { required = false, label = field } = {}) {
  const raw = body[field];
  const limit = LIMITS[field];

  if (raw === undefined || raw === null) {
    return required ? { error: `${label} is required.` } : { value: '' };
  }
  if (typeof raw !== 'string') return { error: `${label} must be text.` };

  const value = raw.trim();
  if (required && value.length === 0) return { error: `${label} is required.` };
  if (value.length > 0 && value.length < limit.min) {
    return { error: `${label} must be at least ${limit.min} characters.` };
  }
  if (value.length > limit.max) {
    return { error: `${label} must be at most ${limit.max} characters.` };
  }
  return { value };
}

/** Runs a set of field checks and collects every error, not just the first. */
function collect(body, specs) {
  const errors = {};
  const data = {};
  const src = body && typeof body === 'object' ? body : {};
  for (const [field, opts] of Object.entries(specs)) {
    const { value, error } = checkString(src, field, opts);
    if (error) errors[field] = error;
    else data[field] = value;
  }
  return { data, errors };
}

function validateRegistration(body) {
  const { data, errors } = collect(body, {
    name: { required: true, label: 'Name' },
    email: { required: true, label: 'Email' },
    password: { required: true, label: 'Password' }
  });
  if (!errors.email && !EMAIL_RE.test(data.email)) errors.email = 'Email is not valid.';
  if (!errors.password && Buffer.byteLength(data.password, 'utf8') > PASSWORD_MAX_BYTES) {
    errors.password = 'Password must be at most 72 characters (fewer if it uses non-English letters).';
  }
  if (data.email) data.email = data.email.toLowerCase();
  return { data, errors };
}

function validateListing(body, { partial = false } = {}) {
  const specs = {
    title: { required: !partial, label: 'Title' },
    category: { required: !partial, label: 'Category' },
    description: { required: !partial, label: 'Description' },
    availability: { label: 'Availability' },
    contact: { label: 'Contact details' }
  };
  // On a partial update only validate fields that were actually sent.
  if (partial) {
    for (const f of Object.keys(specs)) if (!(body && f in body)) delete specs[f];
  }
  const { data, errors } = collect(body, specs);

  if ('category' in data && !errors.category && !CATEGORIES.includes(data.category)) {
    errors.category = 'Category is not allowed.';
  }
  if (partial && body && 'status' in body) {
    if (!['active', 'inactive'].includes(body.status)) errors.status = 'Status must be active or inactive.';
    else data.status = body.status;
  }
  return { data, errors };
}

function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

module.exports = {
  CATEGORIES, LIMITS, PASSWORD_MAX_BYTES, checkString, collect,
  validateRegistration, validateListing, hasErrors
};
