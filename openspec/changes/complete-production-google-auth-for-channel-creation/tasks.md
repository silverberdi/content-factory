## 1. Implement verified production identity

- [x] 1.1 Add Google ID token verification with configured audience and pass only the verified email into invitation/owner identity resolution.
- [x] 1.2 Add an anonymous read-only auth configuration endpoint exposing only the Google web client ID; pass `GOOGLE_OAUTH_CLIENT_ID` through production Compose and document it in the example environment.
- [x] 1.3 Add API tests for authorized owner, invalid token, unauthenticated request, uninvited identity, and missing configuration.

## 2. Connect the PWA sign-in flow

- [x] 2.1 Add a Google sign-in view that obtains the GIS ID token from public auth configuration and displays missing-config or SDK-load failures.
- [x] 2.2 Add in-memory auth state and an HTTP interceptor; remove fabricated user fallback and hide the protected shell until `/identity/me` succeeds.
- [x] 2.3 Add frontend tests for sign-in, bearer attachment, rejected-token clearing, and no fabricated identity after 401.

## 3. Verify the user journey

- [x] 3.1 Add a browser sign-in flow proving the app stays gated until `/identity/me` accepts the bearer token and that channel requests include it.
- [x] 3.2 Verify API authorization for unauthenticated, uninvited, invalid-token, and authorized-owner channel creation; verify real web/Nginx/API/PostgreSQL create and duplicate flows in the isolated container E2E.
- [x] 3.3 Run relevant frontend build/unit, Playwright sign-in E2E, API identity/channel tests, OpenSpec validation, and container E2E checks.
- [ ] 3.4 Perform human Google sign-in and channel creation at desktop and mobile; synchronize canonical documentation if required and complete independent review.
