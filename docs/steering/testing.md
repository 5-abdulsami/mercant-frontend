# Testing — mercant-frontend

| Layer     | Tool       | Covers                                                                                           |
| --------- | ---------- | ------------------------------------------------------------------------------------------------ |
| Unit      | Vitest     | money parsing/formatting, POS calculations (same cases as backend), cart store (retry ids)       |
| E2E smoke | Playwright | onboarding → product → barcode scan → payment → receipt → sales/inventory updated; auth redirect |

```bash
npm test                       # unit
cd ../mercant-backend && docker compose up -d --build   # backend stack for e2e
npm run test:e2e               # starts Vite automatically
```

E2E tests create their own uniquely named businesses and never depend on seed data.
