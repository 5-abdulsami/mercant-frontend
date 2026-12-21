# Operations — mercant-frontend

- Local: `npm run dev` (Vite on :5173, proxies `/api` to :8000).
- CI (`.github/workflows/ci.yml`): lint → format → typecheck → unit → build → Playwright against
  the backend Docker stack → _(main, when `AWS_DEPLOY_ENABLED=true`)_ GitHub OIDC → `s3 sync`
  (hashed assets immutable, `index.html` no-cache) → CloudFront invalidation of `/index.html`.
- Targets and public Cognito config are read from SSM `/mercant/{env}/frontend/*` and
  `/mercant/{env}/cognito/*`; the OIDC role may only write this bucket and invalidate this distribution.
- Rollback: re-run the deploy job for the previous commit (static, atomic per file set).
- CloudFront must route SPA deep links (403/404 → `/index.html`, 200) — configured in mercant-infra.
