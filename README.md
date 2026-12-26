# Vultrix

**Business software for auto repair shops and small businesses: estimates, repair orders, inventory, invoices and online payments in one place.**

### [vultrix.net](https://vultrix.net) · [Try the live demo](https://vultrix.net/demo) (no sign-up)

![Vultrix dashboard](docs/images/dashboard.jpg)

Vultrix began as shop management software for one repair shop, Noor Auto Repair. It is now a live subscription product that also serves general businesses and personal accounts.

## What it does

- **Run the shop:** customers, vehicles with VIN decoding, repair orders, inspections, technicians, scheduling and service reminders
- **Get paid:** estimates, PDF invoices, deposits and online card payments through Stripe
- **Stay on top of it:** inventory with low-stock alerts, expenses, budgets, goals and financial reports
- **Ask the AI assistant:** it can look up finances, adjust inventory or add calendar events through a fixed set of tools
- **Serve customers online:** a storefront and private links for viewing and paying invoices
- **Move in easily:** import from other shop systems without creating duplicates

![A repair order](docs/images/repair-order.jpg)

## Engineering highlights

- **Multi-tenant.** Many businesses share one app and database, with each query scoped to the signed-in organization.
- **Payments on two levels.** Stripe handles both Vultrix subscriptions and each shop's own customer payments. Webhooks are signature-checked and tied to the right account, so one shop can't affect another's records.
- **Security.** Two-factor authentication, signed sessions, and AES-256-GCM encryption for customers' own AI keys.
- **A real schema.** More than 90 data models and 100 migrations, applied automatically on deploy.
- **Checked on every pull request.** Type checking, linting and 200+ automated tests run in CI.

## Tech

TypeScript · Next.js 16 · React 19 · PostgreSQL (Neon) · Prisma · Tailwind CSS 4 · Stripe · Resend · Vercel · GitHub Actions

## Run it locally

You need Node 22, pnpm 10 and a PostgreSQL database.

```bash
git clone https://github.com/Micron2005/vultrix.git
cd vultrix/qna-noor-auto
pnpm install
# create .env with DATABASE_URL and SESSION_SECRET
pnpm db:migrate
pnpm db:seed
pnpm dev          # http://localhost:3000
```

The app lives in [`qna-noor-auto/`](qna-noor-auto). Its [developer README](qna-noor-auto/README.md) covers the scripts and project layout, and [DEPLOY.md](qna-noor-auto/DEPLOY.md) covers production.
