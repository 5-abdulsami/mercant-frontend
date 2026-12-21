# Tech — mercant-frontend

| Area         | Choice (Approved unless noted)                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Build        | Vite 8, React 19, TypeScript 5.9 (strict, `noUncheckedIndexedAccess`)                                           |
| Styling      | Tailwind CSS v4 (`@theme` tokens in `src/styles/index.css`) + shadcn/ui-style components in `src/components/ui` |
| Server state | TanStack Query 5 (all API data). Zustand only for the POS cart.                                                 |
| Forms        | React Hook Form + Zod 4                                                                                         |
| Tables       | TanStack Table **v8** (v9 changed its API; upgrade deliberately)                                                |
| Routing      | React Router 8 data router, lazy-loaded route modules                                                           |
| API client   | `openapi-fetch` typed by `openapi-typescript` from the backend OpenAPI (`npm run gen:api`)                      |
| Auth         | Mock (local) / Cognito Hosted UI + PKCE via `oidc-client-ts` (lazy-loaded)                                      |
| Tests        | Vitest + Testing Library; Playwright smoke tests                                                                |
| Hosting      | Static build on S3 + CloudFront (no frontend compute); `/api/*` routed by CloudFront to the ALB                 |

TypeScript is pinned to 5.9 because `openapi-typescript` and `typescript-eslint` do not yet
support newer majors. **Deferred:** offline POS storage (ADR-008), i18n framework, PWA.
