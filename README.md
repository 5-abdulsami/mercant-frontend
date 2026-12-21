# mercant-frontend

**Mercant — Run Your Retail.** The web app for Mercant: a fast, keyboard-first **POS**, the
**back office** (products, inventory, sales, reports, imports/exports, settings, team) and the
**platform admin** console — one React SPA served from S3 + CloudFront.

## Quick start

```bash
# 1. Start the backend (see ../mercant-backend/README.md), e.g.:
cd ../mercant-backend && docker compose up -d --build && docker compose exec api python -m app.cli seed-demo
docker compose exec api python -m app.cli create-platform-admin --email admin@example.com

# 2. Run the app
cd ../mercant-frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api to http://localhost:8000)
```

Sign in with any email (local mock identity provider) to create a new shop, or use the demo
accounts on the login page: **owner@example.com**, **cashier@example.com**, **admin@example.com**.

## POS keyboard shortcuts

| Key               | Action                                          |
| ----------------- | ----------------------------------------------- |
| `F2`              | Focus search / scanner input                    |
| `Enter`           | Add scanned barcode/SKU (or highlighted result) |
| `↑` `↓`           | Move through search results                     |
| `F9`              | Open payment                                    |
| `Enter` (payment) | Complete sale · (receipt) start a new sale      |

## Scripts

| Command                                 | What                                             |
| --------------------------------------- | ------------------------------------------------ |
| `npm run dev` / `build` / `preview`     | Vite                                             |
| `npm run lint` / `typecheck` / `format` | ESLint, `tsc`, Prettier                          |
| `npm test`                              | Vitest unit tests                                |
| `npm run test:e2e`                      | Playwright smoke tests (backend must be running) |
| `npm run gen:api`                       | Regenerate API types from the backend OpenAPI    |

## Configuration

Build-time `VITE_*` variables only (see `.env.example`). `VITE_AUTH_PROVIDER=cognito` plus the
Cognito authority/client id/domain switch to the Cognito Hosted UI (PKCE). No secrets.

## Docs

[Steering](docs/steering/) · [Master spec](docs/master-spec.md) · ADRs: `mercant-backend/docs/adr/`
