<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Working in this repo

The app lives in `qna-noor-auto/`; run every command from there. See
`README.md` for what the product is and `DEPLOY.md` for production setup.

## Before you push

```bash
pnpm typecheck && pnpm lint && pnpm test
```

CI runs the same three. Lint is kept at **zero warnings**, not just zero
errors. `pnpm test` picks up every `src/**/*.test.ts` automatically: put
tests next to the code they cover and keep `src/lib` logic framework-free so
it stays unit-testable.

## Multi-tenancy: every query is scoped to an org

Each tenant row has an `orgId`. Nothing enforces scoping automatically, so
every server action and route handler must do it explicitly:

- Get the org from the session (`requireOrgId()`, `requireUser()` or a
  module helper such as `requireAutoShop()`), never from form data or params.
- Load the record with **both** `id` and `orgId`
  (`findFirst({ where: { id, orgId } })`) before reading, updating or deleting
  it, and bail if it's not found. `update`/`delete` by bare `id` is only safe
  after that check.
- Child rows (lines, items, photos) must be checked through their owning
  parent's `orgId`.

## Soft-deleted repair orders

`db` (from `@/lib/db`) hides `deletedAt` repair orders only on **top-level**
`repairOrder` queries. Nested `include`/`select` of repair orders and
`_count` are not filtered, so pass `ACTIVE_RO_WHERE` there. `dbBase` sees
everything and is only for trash/restore.

## Security conventions

- Post-login redirects go through `safeNext()` (`src/lib/safeNext.ts`).
- Session signing uses `getSessionSecret()` (`src/lib/auth.ts`), which throws
  in production if `SESSION_SECRET` is unset. Don't add another fallback.
- Cron routes must check `isAuthorizedCron()` (`src/lib/cronAuth.ts`).

## Database changes

Edit `prisma/schema.prisma`, then `pnpm db:migrate` to generate a migration
and commit it. Production applies migrations on deploy
(`prisma migrate deploy` in `pnpm build`), so migrations must be safe to run
against live data.
