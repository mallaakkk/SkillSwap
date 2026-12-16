# SkillSwap – testing evidence

This document maps each piece of "planned evidence" in our approved proposal to where it is in the repository. We collected evidence in three ways:

1. Automated API tests (`npm test`): 38 tests across 5 suites, run against a temporary SQLite file. Output: [evidence/test-output.txt](evidence/test-output.txt).
2. An API transcript (`npm run evidence`): a script that seeds a fresh database, starts the real server, sends each request, records the exact request and response, queries the database, and restarts the server in a new process. Output: [evidence/api-transcript.md](evidence/api-transcript.md).
3. Browser screenshots of the interface for each journey, in [evidence/screenshots/](evidence/screenshots/).

All three can be regenerated from a clean clone (see the last section).

## Proposal evidence → where to find it

### J1 – Browse or discover

| Planned evidence (proposal) | Where |
|---|---|
| Listings page before a filter | `screenshots/J1-1-all-listings.png` |
| Listings page after search + category filter | `screenshots/J1-2-search-sql-programming.png` (search "sql", category Programming, 1 result) |
| Corresponding GET request and response | `api-transcript.md` → J1 steps 1, 2 and 4 |
| Server returned matching active listings from the database | `api-transcript.md` → J1 step 3 runs the same filter in SQL and gets the same row |
| Empty state when nothing matches | `screenshots/J1-3-empty-state.png`, `api-transcript.md` → J1 step 5 |

### J2 – Create or submit

| Planned evidence (proposal) | Where |
|---|---|
| Create-listing form | `screenshots/J2-1-form-validation-errors.png` |
| Invalid submission: missing title | `api-transcript.md` → J2 step 1 (400, `"Title is required."`) |
| Invalid submission: overlong description | `api-transcript.md` → J2 step 2 (1001 characters, 400) |
| Other invalid cases | J2 step 2 (title of only spaces), step 3 (category not allowed), step 4 (not signed in, 401) |
| Invalid data never reaches the database | `api-transcript.md` → J2 step 5 (count is 0) |
| Valid POST request and response | `api-transcript.md` → J2 step 6 (201 Created) |
| Saved record in the database | `api-transcript.md` → J2 step 7 (title trimmed, `owner_id` from the session, `status = active`) |
| Listing still available after a server restart | `api-transcript.md` → J2 steps 8–9; also the automated "Persistence" test |
| Success message and new listing in the interface | `screenshots/J2-2-created-success.png` |

The invalid requests in the transcript are sent straight to the API, not through the form. This shows the server rejects them even when browser-side validation is bypassed, which is the example given in section 4 of the proposal.

### J3 – Review or update

| Planned evidence (proposal) | Where |
|---|---|
| Retrieving a request (GET) | `api-transcript.md` → J3 step 2 |
| Unauthorized update by a different student, and the rejection | `api-transcript.md` → J3 step 3 (Sara, 403 Forbidden) and step 4 (the requester herself, 403) |
| Database unchanged after the rejected attempts | `api-transcript.md` → J3 step 5 (still `pending`) |
| Authorized update (PATCH) | `api-transcript.md` → J3 step 7 (owner accepts, 200) and step 10 (owner marks completed) |
| Changed status in persistent storage | `api-transcript.md` → J3 steps 8 and 11 |
| Requester sees the updated status | `api-transcript.md` → J3 step 9; `screenshots/J3-4-requester-sees-accepted.png` |
| Updated interface for the owner | `screenshots/J3-2-owner-received-pending.png` → `J3-3-owner-accepted.png` → `J3-5-owner-completed.png` |

J3 step 6 also shows that the owner cannot skip from `pending` to `completed` (409 Conflict).

## Automated test cases

Each test runs through the HTTP layer with `supertest`, so it covers routing, middleware, validation and SQL together. Where a test checks that something was saved (or not saved), it reads the SQLite file directly.

| Suite | Tests | What they check |
|---|---|---|
| Authentication | 4 | Duplicate email (case-insensitive) → 409; bad email and short password → 400 with field errors; wrong password → 401; the password hash is never returned; the cookie is `HttpOnly`; protected routes → 401 when signed out |
| J2 – Create a skill listing | 10 | Valid create → 201 with trimmed title, active status and the owner from the session; `owner_id` in the body is ignored; six invalid inputs (missing title, title of spaces, 81-char title, 1001-char description, unknown category, title sent as a number) each → 400 with the row count unchanged; malformed JSON → 400; only the owner can edit or delete (403 for others) |
| J1 – Browse and search | 8 | Lists active listings without signing in; search is case-insensitive; inactive listings are hidden; category filter; search and category combined; no match → empty list; `%` is matched literally; unknown category → 400 |
| J3 – Review and update | 15 | Send a request; duplicate open request → 409; own listing → 400; appears in owner's "received" and requester's "sent"; non-participant cannot view it (403); a different student cannot accept (403, DB unchanged); the requester cannot accept (403); signed out → 401; pending → completed → 409; invalid status → 400; owner accepts (DB updated, emails now shared, requester sees it); accepted → rejected → 409; owner completes; owner rejects another request; deleting a listing deletes its requests |
| Persistence | 1 | Opens a second database connection and a second app instance on the same file (a simulated restart); the listing and the session cookie both still work |

Result: 38 passed, 0 failed (see `evidence/test-output.txt`).

## Manual checks for the live demo

These are the steps we use when demonstrating in the browser with DevTools open (Network tab) and the database open in DB Browser for SQLite (`data/skillswap.db`).

1. `npm run seed -- --reset`, then `npm start`.
2. J1: open `/`, type "sql", pick Programming. In the Network tab, select the `listings?q=sql&category=Programming` request and show the response. Then search for something that doesn't exist to show the empty state.
3. J2: sign in as `ahmed@student.test`, open My listings, and submit an empty form (browser-side errors). Then submit a valid listing and show the `POST /api/listings` request (201). Refresh the `listings` table in DB Browser to show the new row. Stop the server with Ctrl+C, run `npm start` again, and reload the page: the listing is still there.
4. To show the server rejects bad input even without the form, run this in the browser console while signed in:
   ```js
   fetch('/api/listings', { method: 'POST', headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ title: '', category: 'Programming', description: 'x'.repeat(1001) }) })
     .then(r => r.json()).then(console.log)
   ```
   The response is 400 with errors for `title` and `description`.
5. J3: sign in as `malak@student.test` and request the listing Ahmed just published. Sign in as `sara@student.test` and run in the console (replace `37` with the request id from the Network tab):
   ```js
   fetch('/api/requests/37', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ status: 'accepted' }) }).then(r => console.log(r.status))
   ```
   It prints `403`. Sign in as Ahmed, open Requests and click Accept, then Mark completed. Check the `requests` table after each step, and sign in as Malak to show the status on her Sent tab.

## Regenerating the evidence

```bash
npm install
npm test                                   # 38 tests
node --test --test-reporter=spec --test-reporter-destination=docs/evidence/test-output.txt test/api.test.js
npm run evidence                           # rewrites docs/evidence/api-transcript.md
```

The second test command lets Node write the file itself. Redirecting with `>` in Windows PowerShell can save it as UTF-16.

`npm run evidence` uses its own database file (`data/evidence.db`) and port 3456, so it does not touch your working data. The screenshots were taken with a headless Chromium browser against a freshly seeded database; dates in them show when they were captured.

## Known limitations

- Login has no rate limiting. A production version would add a limit per IP and per account (for example with `express-rate-limit`).
- There is no "forgot password" flow, and emails are not verified, so anyone could register with any address. Restricting sign-up to `@msa.edu.eg` addresses would be a small change in `validateRegistration`.
- Search uses SQL `LIKE`, which is fine for hundreds of listings. For a much larger table we would switch to SQLite's FTS5 full-text index.
- The requester cannot cancel a pending request. The proposal did not include it. Adding it means three small changes: a `cancelled: { from: 'pending', by: 'requester' }` entry in `TRANSITIONS`, a requester check in the PATCH handler, and `'cancelled'` added to the status `CHECK` constraint in `src/db.js`.
