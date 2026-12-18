# SkillSwap: student skills exchange platform

SkillSwap is a web application where university students publish skills they can teach, search what other students offer, and send requests to learn. The owner of a listing accepts or rejects each request and marks accepted sessions as completed. The lessons themselves happen outside the app: once a request is accepted, each side sees the other's email so they can arrange the session.

CSE362c / CSE5531, Fall 2026. Team: Malak Emad (231505), Ahmed Elsayed (237801).

![SkillSwap home page with the newest listings and the category filter](docs/evidence/screenshots/J1-1-all-listings.png)

## Tech stack

- Front end: HTML5, CSS3 and vanilla JavaScript (no framework, no build step)
- Server/API: Node.js with Express 5
- Persistent data: SQLite through `better-sqlite3` (one file, `data/skillswap.db`)
- Passwords: hashed with `bcryptjs` (10 salt rounds)
- Tests: Node's built-in test runner (`node:test`) with `supertest`

## Requirements

- Node.js 22 or newer (`better-sqlite3` 13 does not support older versions). We developed and tested on Node 22. Check yours with `node -v`.
- npm, which comes with Node.

No database server is needed, because SQLite creates its file on the first run.

## Setup and running

```bash
git clone https://github.com/mallaakkk/SkillSwap.git
cd SkillSwap
npm install
npm run seed       # adds 20 demo students, 48 listings and 36 requests
npm start
```

Open http://localhost:3000.

All 20 demo accounts use the password `Password123`, and `npm run seed` prints the full list. For example:

| Email | Name |
|---|---|
| ahmed@student.test | Ahmed Elsayed |
| malak@student.test | Malak Emad |
| sara@student.test | Sara Hassan |
| omar@student.test | Omar Khaled |

Other commands:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm run seed -- --reset` | Deletes all data, then seeds the demo data again |
| `npm test` | Runs the 40 automated API tests against a temporary database |
| `npm run evidence` | Regenerates `docs/evidence/api-transcript.md` (requests, responses and database rows for J1–J3) |

Environment variables (both optional): `PORT` (default `3000`) and `DB_FILE` (default `data/skillswap.db`). Set `NODE_ENV=production` when serving over HTTPS so the session cookie gets the `Secure` flag.

### Troubleshooting

- `npm install` fails on `better-sqlite3`: check `node -v`. If the version is older than 22, or too new to have a prebuilt binary, switch to Node 22 LTS and run `npm install` again.
- PowerShell says "running scripts is disabled on this system": use `npm.cmd` in place of `npm` (for example `npm.cmd install`).
- `npm install` fails with `EPERM` on Windows: move the project to a normal folder inside your user folder, such as `C:\Users\<you>\SkillSwap`. The root of a drive, and folders protected by Windows Security's "Controlled folder access", can block Node from creating `node_modules`.

## Project structure

```
server.js               starts the HTTP server
src/
  app.js                builds the Express app: headers, routes, static files, error handler
  db.js                 opens SQLite and creates the tables (users, sessions, listings, requests)
  auth.js               session cookie handling, loadUser and requireAuth middleware
  validation.js         allowed categories, field length limits, validation helpers
  routes/auth.js        register, login, logout, current user, edit profile
  routes/listings.js    J1 browse/search, J2 create, edit, delete
  routes/requests.js    send a request, received/sent lists, J3 status changes
public/                 HTML pages, logo.svg, favicon.svg, styles.css and the page scripts
scripts/seed.js         fills the database with the demo data
scripts/demo-data.js    the fictional demo students, listings and requests
scripts/evidence.js     generates the API evidence transcript
test/api.test.js        automated tests
docs/TESTING.md         test plan and evidence index
docs/evidence/          test output, API transcript, screenshots
```

## The three user journeys

### J1: Browse or discover

`GET /api/listings?q=&category=` in `src/routes/listings.js`. The server returns only listings with status `active`. The search text matches the title or description (case-insensitive, with `%` and `_` escaped so they are matched literally), and the category must be one of the allowed values. The page (`public/index.html`, `public/js/browse.js`) keeps the filters in the URL, so a filtered view can be bookmarked or refreshed.

### J2: Create or submit

`POST /api/listings`. The server trims every field, then checks it: title 3–80 characters, description 10–1000, availability and contact up to 200 each, and the category against the allow-list in `src/validation.js`. Non-string values are rejected. The owner always comes from the session, so an `owner_id` sent in the body is ignored. The browser form repeats the basic checks for quick feedback, but the server runs every check again.

### J3: Review or update

`PATCH /api/requests/:id` with `{"status": "accepted" | "rejected" | "completed"}`. Allowed changes are listed in one table (`TRANSITIONS` in `src/routes/requests.js`):

| From | To | Who |
|---|---|---|
| pending | accepted | listing owner |
| pending | rejected | listing owner |
| accepted | completed | listing owner |

A signed-out user gets 401, any signed-in user who is not the listing owner gets 403, a value outside the three gets 400, and a change that skips a step (for example pending → completed) gets 409. The SQL update includes `AND status = <expected old status>`, so if two tabs click at the same time only one change is saved.

## API reference

All request and response bodies are JSON. Errors look like `{"error": "...", "fields": {"title": "..."}}`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create an account and sign in |
| POST | `/api/auth/login` | – | Sign in |
| POST | `/api/auth/logout` | – | Sign out |
| GET | `/api/auth/me` | – | Current user, or `null` |
| PATCH | `/api/auth/me` | yes | Update own name and bio |
| GET | `/api/users/:id` | – | Public profile and active listings |
| GET | `/api/categories` | – | Allowed categories |
| GET | `/api/listings?q=&category=` | – | Search active listings (J1) |
| GET | `/api/listings/mine` | yes | Own listings, active and inactive |
| GET | `/api/listings/:id` | – | One listing (inactive ones only for the owner) |
| POST | `/api/listings` | yes | Create a listing (J2) |
| PUT | `/api/listings/:id` | owner | Edit fields or set `status` to `active`/`inactive` |
| DELETE | `/api/listings/:id` | owner | Delete a listing and its requests |
| POST | `/api/listings/:id/requests` | yes | Request to learn (not your own listing, one open request per listing) |
| GET | `/api/requests/received` | yes | Requests on my listings |
| GET | `/api/requests/sent` | yes | Requests I sent |
| GET | `/api/requests/:id` | participant | One request |
| PATCH | `/api/requests/:id` | owner | Change status (J3) |

## Security

- Sessions are random 256-bit tokens stored in the `sessions` table, so a signed-in user stays signed in after a server restart. The cookie is `HttpOnly` and `SameSite=Lax`, and it expires after 7 days.
- Login gives the same message for an unknown email and a wrong password.
- Passwords are limited to 72 bytes, because bcrypt ignores everything after the 72nd byte. A longer password is refused at registration and never matches at login.
- Every value in an SQL statement is passed as a bound parameter, which prevents SQL injection.
- The front end builds the page with `textContent`, never `innerHTML`, so text written by users cannot inject HTML or scripts. The Content-Security-Policy header only allows scripts and styles from the site itself.
- JSON bodies are capped at 20 kB, and malformed JSON returns 400 instead of crashing the request.

## Testing

`npm test` runs 40 automated tests. [docs/TESTING.md](docs/TESTING.md) lists them and links the evidence for each journey: the test output, the API transcript and the screenshots.

## Project report

The final report is in [docs/report/SkillSwap_Project_Report.pdf](docs/report/SkillSwap_Project_Report.pdf), with an editable Word copy next to it.
