# FlipLedger

Anonymous validation landing page and live profit calculator for cross-marketplace resellers.

FlipLedger shows true net profit after marketplace fees, shipping, COGS, and mileage. Visitors can try the calculator, join the waitlist, and download a free Reseller Profit Tracker CSV.

## What is on the page

- Hero with waitlist and calculator calls to action
- Live profit demo preloaded with sample flips
- Feature highlights for COGS, fees, mileage, unsold inventory, and CSV export
- Free template offer plus a $29 founding-member interest check (no payment collected)
- Waitlist form that stores signups and unlocks the CSV template

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Local signups persist in `.pglite/`. If this machine already has `DATABASE_URL` set for another database, unset it so FlipLedger uses the local PGlite store.

## API

- `POST /api/waitlist` — save email, optional marketplaces, and founding-member interest; returns a template download URL
- `GET /api/waitlist/template?token=...` — download the CSV after signup
- `GET /api/waitlist/stats` — signup counts only; emails are never returned

## Production

The published app uses Postgres via `DATABASE_URL`. Schema lives in `migrations/`. Build with:

```bash
npm run build
```

Grok Build publishes the copy in `flipledger-live/`, which is a new app folder so this account can host FlipLedger without changing the earlier `flipledger-e0de` deployment.

## Privacy

The brand is anonymous. There is no founder name, bio, or photo. Public stats expose counts only.
