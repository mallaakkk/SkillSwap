# SkillSwap: testing evidence

This document shows where to find each piece of planned evidence from our approved proposal. We collected the evidence in three ways:

1. Automated API tests (`npm test`): 40 tests in 5 suites, run against a temporary SQLite file. The output is in [evidence/test-output.txt](evidence/test-output.txt).
2. An API transcript (`npm run evidence`): a script that seeds a fresh database, starts the server, sends each request, records the request and response, queries the database, and restarts the server in a new process. The output is in [evidence/api-transcript.md](evidence/api-transcript.md).
3. Browser screenshots of the interface for each journey, in [evidence/screenshots/](evidence/screenshots/).

## Evidence for each journey

### J1: Browse or discover

| Planned evidence (proposal) | Where |
|---|---|
| Listings page before a filter | [J1-1-all-listings](evidence/screenshots/J1-1-all-listings.png) |
| Listings page after search + category filter | [J1-2-search-sql-programming](evidence/screenshots/J1-2-search-sql-programming.png) (search "sql", category Programming, 1 result) |
| Corresponding GET request and response | [API transcript](evidence/api-transcript.md), J1 steps 1, 2 and 4 |
| Server returned matching active listings from the database | [API transcript](evidence/api-transcript.md), J1 step 3 runs the same filter in SQL and gets the same row |
| Empty state when nothing matches | [J1-3-empty-state](evidence/screenshots/J1-3-empty-state.png), [API transcript](evidence/api-transcript.md), J1 step 5 |

### J2: Create or submit

| Planned evidence (proposal) | Where |
|---|---|
| Create-listing form | [J2-1-form-validation-errors](evidence/screenshots/J2-1-form-validation-errors.png) |
| Invalid submission: missing title | [API transcript](evidence/api-transcript.md), J2 step 1 (400, `"Title is required."`) |
| Invalid submission: overlong description | [API transcript](evidence/api-transcript.md), J2 step 2 (1001 characters, 400) |
| Other invalid cases | J2 step 2 (title of only spaces), step 3 (category not allowed), step 4 (not signed in, 401) |
| Invalid data never reaches the database | [API transcript](evidence/api-transcript.md), J2 step 5 (count is 0) |
| Valid POST request and response | [API transcript](evidence/api-transcript.md), J2 step 6 (201 Created) |
| Saved record in the database | [API transcript](evidence/api-transcript.md), J2 step 7 (title trimmed, `owner_id` from the session, `status = active`) |
| Listing still available after a server restart | [API transcript](evidence/api-transcript.md), J2 steps 8–9; also the automated "Persistence" test |
| Success message and new listing in the interface | [J2-2-created-success](evidence/screenshots/J2-2-created-success.png) |

The invalid requests in the transcript are sent straight to the API, so the browser-side checks are bypassed and the errors come from the server. This is the example given in section 4 of the proposal.

### J3: Review or update

| Planned evidence (proposal) | Where |
|---|---|
| Retrieving a request (GET) | [API transcript](evidence/api-transcript.md), J3 step 2 |
| Unauthorized update by a different student, and the rejection | [API transcript](evidence/api-transcript.md), J3 step 3 (Sara, 403 Forbidden) and step 4 (the requester, 403) |
| Database unchanged after the rejected attempts | [API transcript](evidence/api-transcript.md), J3 step 5 (still `pending`) |
| Authorized update (PATCH) | [API transcript](evidence/api-transcript.md), J3 step 7 (owner accepts, 200) and step 10 (owner marks completed) |
| Changed status in persistent storage | [API transcript](evidence/api-transcript.md), J3 steps 8 and 11 |
| Requester sees the updated status | [API transcript](evidence/api-transcript.md), J3 step 9; [J3-4-requester-sees-accepted](evidence/screenshots/J3-4-requester-sees-accepted.png) |
| Updated interface for the owner | [J3-2-owner-received-pending](evidence/screenshots/J3-2-owner-received-pending.png) → [J3-3-owner-accepted](evidence/screenshots/J3-3-owner-accepted.png) → [J3-5-owner-completed](evidence/screenshots/J3-5-owner-completed.png) |

J3 step 6 also shows that the owner cannot skip from `pending` to `completed` (409 Conflict).

## Automated test cases

Each test runs through the HTTP layer with `supertest`, so it covers routing, middleware, validation and SQL together. Where a test checks that something was saved (or not saved), it reads the SQLite file directly.

| Suite | Tests | What they check |
|---|---|---|
| Authentication | 6 | Duplicate email (case-insensitive) → 409; bad email and short password → 400 with field errors; a password over 72 bytes → 400; a password that only shares the first 72 bytes of the real one → 401; wrong password → 401; the password hash is never returned; the cookie is `HttpOnly`; protected routes → 401 when signed out |
| J2: Create a skill listing | 10 | Valid create → 201 with trimmed title, active status and the owner from the session; `owner_id` in the body is ignored; six invalid inputs (missing title, title of spaces, 81-char title, 1001-char description, unknown category, title sent as a number) each → 400 with the row count unchanged; malformed JSON → 400; only the owner can edit or delete (403 for others) |
| J1: Browse and search | 8 | Lists active listings without signing in; search is case-insensitive; inactive listings are hidden; category filter; search and category combined; no match → empty list; `%` is matched literally; unknown category → 400 |
| J3: Review and update | 15 | Send a request; duplicate open request → 409; own listing → 400; appears in owner's "received" and requester's "sent"; non-participant cannot view it (403); a different student cannot accept (403, DB unchanged); the requester cannot accept (403); signed out → 401; pending → completed → 409; invalid status → 400; owner accepts (DB updated, emails now shared, requester sees it); accepted → rejected → 409; owner completes; owner rejects another request; deleting a listing deletes its requests |
| Persistence | 1 | Opens a second database connection and a second app instance on the same file (a simulated restart); the listing and the session cookie both still work |

Result: 40 passed, 0 failed (see [evidence/test-output.txt](evidence/test-output.txt)).

## Defect found and fixed: long passwords

bcrypt only uses the first 72 bytes of a password. Registration used to accept up to 128 characters, so a student with a long password could sign in with any other password that started with the same 72 characters.

The two tests for this were written first and run against the old code. Both failed: registering a 73-character password returned 201 instead of 400, and signing in with the real 72 characters plus extra text returned 200 instead of 401. That run is saved in [evidence/defect-before.txt](evidence/defect-before.txt) (38 passed, 2 failed).

The fix checks the password length in bytes: registration refuses anything over 72 bytes, and login rejects it before calling bcrypt. The register form now allows 8 to 72 characters. After the fix both tests pass (40 passed, 0 failed).

## Keyboard check

On 18 Dec 2026 the three journeys were run in Chrome with only Tab, Shift+Tab, Enter and the arrow keys: search for "sql" in Programming (J1), sign in and publish a listing (J2), then accept a request and mark it completed (J3). Every step worked and the focus outline was visible on each link, button and field. One problem showed up: after Accept, the list is redrawn and focus fell back to the page, so the next Tab started from the wrong place. `public/js/requests.js` now moves focus to the same request's next button (Mark completed), or to its title when no action is left, and a second run confirmed it.

## Demo walkthrough

These steps show the three journeys in the browser, with DevTools open on the Network tab and the database open in DB Browser for SQLite (`data/skillswap.db`).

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
   It prints `403`. Sign in as Ahmed, open Requests and click Accept, then Mark completed. Check the `requests` table after each step, and sign in as Malak to show the status on the Sent tab.

## Regenerating the evidence

```bash
npm install
npm test                                   # 40 tests
node --test --test-reporter=spec --test-reporter-destination=docs/evidence/test-output.txt test/api.test.js
npm run evidence                           # rewrites docs/evidence/api-transcript.md
```

The second test command lets Node write the file itself. Redirecting with `>` in Windows PowerShell can save it as UTF-16.

`npm run evidence` uses its own database file (`data/evidence.db`) and port 3456, so it does not touch `data/skillswap.db`. The screenshots were taken in headless Chrome against a freshly seeded database.

## Limitations

- Login: there is no rate limiting. A production version would limit attempts per IP and per account.
- Accounts: emails are not verified and there is no password reset. A production version would send a confirmation link and accept only university addresses.
- Search: it uses SQL `LIKE`, which suits hundreds of listings. A much larger table would need SQLite's FTS5 full-text index.
