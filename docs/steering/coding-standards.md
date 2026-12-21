# Coding standards — mercant-frontend

- `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` must pass.
- **Money is integer minor units.** Parse input with `parseMoney`, display with `formatMoney`;
  never use `parseFloat` (lint-banned) or float arithmetic on amounts.
- Use the generated API types (`Schemas['…']`); never hand-write response types. Regenerate with
  `npm run gen:api` when the backend contract changes.
- Errors: API calls go through `unwrap()`, which throws `ApiError` (problem+json); show messages
  with `<ErrorAlert>` / `errorMessage()`.
- Sales are created with a client UUID + `Idempotency-Key` that are reused on retry and reset
  whenever the cart changes (`useCart.checkoutIds`).
- Accessibility: every input has a label; dialogs have titles; charts include a table view.
- No secrets in the bundle: only `VITE_*` public config (Cognito ids are public by design).
