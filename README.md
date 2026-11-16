# 123 Pickleball Court · P19 Avenue

Private booking prototype in Thai, responsive for mobile and desktop. Standard Next.js (App Router) with a local SQLite database.

## Stack
- Next.js 16 (App Router) + React 19 + Tailwind 4
- Local SQLite through Node's built-in `node:sqlite` — database file `data/app.db` (created automatically on first request)
- Slips stored on the local filesystem under `data/slips/`
- Drizzle for schema and migrations (`db/schema.ts`, `drizzle/*.sql`)

## Run
```bash
npm install          # or: pnpm install
npm run dev          # http://localhost:3000

npm run build && npm start   # production
```
The schema is applied automatically the first time the database is opened.

## Product behavior
- Four indoor courts, 07:00–23:00, 1–4 consecutive hours per booking, booking horizon 90 days.
- Off-peak THB 320/hour; Peak THB 450/hour. Sample Peak rule: weekdays 17:00–23:00 and all weekend hours.
- Soft opening: 50% off the court date from 1–30 November 2026 inclusive. Settings allows changing opening date and Peak rules. A month runs until the same day of the following month, exclusive, clamped for month ends.
- All amounts are computed again server-side. Existing bookings keep their original amount when settings change.
- Phone entry is an explicit prototype: no SMS or OTP. This standalone build has a single local identity (`local-user`); the name + phone profile acts as the login.
- SQLite transactions reserve unique court/date/hour slots atomically. Cancellation releases slots.
- Slips: JPG, PNG, PDF up to 5 MiB, stored under `data/slips/`. Upload changes status to awaiting review, never payment confirmed. No payment provider, bank details, QR payments, or external SMS integration.

## Verification
- `npx tsc --noEmit`
- `node --experimental-strip-types --test tests/booking.test.mjs` — pricing / date / selection logic
- With the app running: `node --experimental-strip-types tests/api-smoke.mjs` — end-to-end API checks (override target with `BASE_URL`)

## Data (gitignored)
- `data/app.db` — SQLite database
- `data/slips/` — uploaded slips
