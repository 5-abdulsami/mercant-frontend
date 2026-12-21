# AGENTS.md — mercant-frontend (portable agent entry point; same rules as CLAUDE.md)

**Mercant — Run Your Retail.** React SPA: POS (`/pos`), back office (`/app`), platform admin (`/platform`).

## Read before any change

`docs/steering/*.md` (product, tech, structure, coding-standards, security, testing, operations),
then `docs/master-spec.md`. Decisions/ADRs live in `mercant-backend/docs/adr/`.

## Non-negotiables

- Money = integer minor units (`lib/money.ts`); POS math only in `features/pos/lib/calc.ts` (mirrors backend).
- Use generated API types (`npm run gen:api`); no hand-written API shapes.
- Frontend checks are UX only; the backend enforces permissions, modules and tenancy.
- Keep the POS fast and keyboard-first (F2 search, Enter scan, F9 pay); no heavy animation.
- No offline/IndexedDB sales storage until an ADR re-opens offline POS.

## Commands

`npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm run test:e2e`
