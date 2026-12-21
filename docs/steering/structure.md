# Structure — mercant-frontend

```text
src/
  app/            providers (Query, toasts), router, query client
  routes/         route trees per area (auth, pos, app, platform) + guards
  layouts/        PosLayout, AppLayout, PlatformLayout
  features/
    auth/ onboarding/ pos/ products/ inventory/ sales/ imports-exports/ reports/ settings/ platform-admin/
  components/     shared UI (ui/ = shadcn-style primitives; DataTable, PageHeader, MoneyInput, …)
  lib/            api client (+ generated schema), money, formatting, uploads, utils
  styles/         Tailwind theme + print styles (80 mm receipts)
tests/            Vitest setup, Playwright e2e
```

## Rules

- Route groups: `/pos/*` (keyboard-first, minimal chrome), `/app/*` (back office), `/platform/*`.
- Features own their pages, hooks and components; share only via `components/` and `lib/`.
- POS checkout logic lives in `features/pos` with **pure, tested** calculations (`lib/calc.ts`)
  mirroring the backend — kept isolated so offline mode can be added later (ADR-008).
- Guards and menus use `me.permissions`/`me.modules` for navigation only; the backend enforces.
- All server data via TanStack Query hooks; mutations invalidate the affected query keys.
