# BILLINGBUILDERTEST_19

Minimal server-rendered app skeleton for the BillingBuilder smoke test slice. Auth is a stubbed,
fixed org+user (see `src/middleware/auth.js`) — no real authentication in v0.

## Setup

```bash
npm install
npm run migrate   # creates the SQLite schema (also runs automatically on `npm start`)
npm start
```

The app listens on `PORT` (default `3000`). SQLite data lives in `data/app.db` by default,
overridable via `DB_PATH`.

## Tests

```bash
npm test
```