# Vultrix

Multi-tenant business software, hosted on Vercel. It started as shop
management for Noor Auto Repair and now serves three account types:

| Account type | What it gets |
| --- | --- |
| `AUTO_SHOP` | Everything: customers, vehicles (NHTSA VIN decode), repair orders with labor/parts/fees, inspections, canned jobs, technicians, service reminders, inventory, invoices + PDFs, payments, reports |
| `BUSINESS`  | The general (non-auto) features: customers, inventory, invoices, financials, reports, schedule, knowledge, import/export |
| `PERSONAL`  | A pick-your-own subset of the general features, plus schedule |

The feature matrix lives in `src/lib/features.ts`.

Cross-cutting modules: goals + routines, notes, people/messages/shared
projects, a public storefront (`/store`), customer portal links (`/p/…`),
an AI assistant (bring-your-own OpenAI/Anthropic key), Stripe billing, and
a paid **music add-on** (`/songs`: songs, lyrics, beat maker, practice tools).

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
  — this Next version has breaking changes; see `AGENTS.md`
- Prisma 6 + **PostgreSQL** (Neon on Vercel)
- Tailwind CSS 4
- Stripe (subscriptions), Resend (email), `pdf-lib`, `papaparse`, Tiptap

## Local development

Requires Node 22, pnpm 10 and a Postgres database (a free Neon branch or a
local Postgres both work).

```bash
pnpm install                       # also runs prisma generate

# .env (never committed)
#   DATABASE_URL="postgresql://…"
#   DIRECT_DATABASE_URL="postgresql://…"   # optional: non-pooled URL for migrations
#   SESSION_SECRET="<64 random chars>"     # required in production

pnpm db:migrate                    # apply migrations
pnpm db:seed                       # demo data (SEED_DEMO=false for defaults only)
pnpm dev                           # http://localhost:3000
```

Production setup, Stripe, cron and the full list of environment variables
are in [`DEPLOY.md`](./DEPLOY.md).

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` | ESLint (kept at zero errors and warnings) |
| `pnpm test` | Runs every `src/**/*.test.ts` with Node's test runner |
| `pnpm build` | `prisma migrate deploy && next build` (used by Vercel) |
| `pnpm db:migrate` | Create/apply a migration in dev |
| `pnpm db:seed` | Seed demo or default data |
| `pnpm db:bootstrap` | Create the starter org, owner and superadmin logins (idempotent) |
| `pnpm admin:reset-2fa -- <username>` | Clear a user's 2FA |
| `pnpm db:reset` | **Destructive.** Wipe the database, re-migrate, re-seed |

CI (`.github/workflows/ci.yml`) runs typecheck, lint and tests on every PR.

## Project layout

```
prisma/            schema.prisma, migrations, seed + bootstrap scripts
src/proxy.ts       auth gate (Next 16's replacement for middleware.ts)
src/app/           routes; server actions live in actions.ts next to pages
src/app/api/       route handlers: login, Stripe webhook, cron, public APIs
src/lib/           domain logic, mostly framework-free and unit-tested
src/components/    shared UI
chrome-extension/  companion browser extension
```

## Importing from Identifix (or another shop system)

1. Export customers + vehicles to CSV from the old system.
2. In the app, open **Import**, upload the file and review the column mapping.
3. Optionally auto-fill year/make/model from the VIN (free, via NHTSA).

Re-running an import updates existing records (matched on the source
system's id where the export has one) instead of duplicating them.
