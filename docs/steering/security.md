# Security — mercant-frontend

- The browser never holds AWS credentials or privileged secrets. Uploads use short-lived
  presigned S3 POSTs issued by the API (size and type enforced by S3 policy).
- Tokens: Cognito ID token (sessionStorage via oidc-client-ts) or mock token (local only).
  A 401 clears the session.
- Hiding a menu is not security: every permission/module/tenant check is enforced by the API.
- Tenant identity is never sent by the client; it is derived from the token server-side.
- Receipts and pages render API data through React (no `dangerouslySetInnerHTML`).
- CloudFront adds security headers (CSP, HSTS, X-Content-Type-Options) — configured in mercant-infra.
