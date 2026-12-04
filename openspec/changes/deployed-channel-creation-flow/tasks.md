## 1. Route PWA API requests through the web origin

- [x] 1.1 Set Angular development and production API base paths to `/api` and confirm the existing development and Nginx proxies handle that path.
- [x] 1.2 Update channel save handling to retain the drawer on API errors and display safe error feedback; confirm success only after persistence and registry reload.
- [x] 1.3 Add focused frontend coverage for successful channel save and a rejected save response.

## 2. Verify deployed channel creation end to end

- [x] 2.1 Add an isolated Compose stack using the production web/API images and a disposable PostgreSQL database, with development bypass restricted to that test stack.
- [x] 2.2 Add a focused Playwright flow that creates a pilot channel through the web container and verifies it appears from a fresh API-backed list read.
- [x] 2.3 Cover duplicate-slug rejection, visible recovery feedback, and absence of a duplicate record in the same browser/API flow.
- [x] 2.4 Add the production-shaped E2E stack to PR validation and guarantee teardown on both success and failure.

## 3. Verify and document the change

- [x] 3.1 Run OpenSpec validation, the focused frontend tests, API channel integration tests, and the production-shaped Playwright E2E spec.
- [ ] 3.2 Perform the channel create and duplicate-slug human verification at desktop and mobile sizes in light and dark themes.
- [ ] 3.3 Complete OpenSpec Verify, synchronize any affected canonical documentation, and obtain the required independent DeepSeek review.
