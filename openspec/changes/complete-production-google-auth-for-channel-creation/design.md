## Context

The API already has a Google bearer authentication handler and invitation/role resolution, but the handler treats the bearer string as an email without verifying a Google token. The Angular app sends no bearer token and `AuthService` fabricates an owner profile on any `/identity/me` failure. Production Compose also does not forward `GOOGLE_CLIENT_ID` to the API. Canonical security requires invitation-only Google OIDC in production and a separate development-only bypass.

## Goals / Non-Goals

**Goals:**
- Connect Google Identity Services sign-in to API authorization with a short-lived ID token.
- Cryptographically validate tokens and audience before resolving identity.
- Keep anonymous users out of the protected app shell and preserve the current development bypass.
- Make missing public client configuration visible and actionable.

**Non-Goals:**
- Replacing the existing role, invitation, owner-bootstrap, or audit model.
- Introducing application-issued refresh tokens, server sessions, or new persistence tables.
- Relaxing production authorization or changing database/deployment topology.

## Decisions

1. **Use Google Identity Services ID tokens.** It matches the canonical Google OAuth/OIDC model and returns a signed ID token for the browser to send to the existing API. Alternatives such as email-as-bearer or development bypass in production are rejected because they do not prove identity.
2. **Verify on the API with Google's supported .NET token validation library.** Validate signature, issuer, expiry, and the configured web client audience before reading the verified email claim. The existing invitation service remains the authority for activation and roles.
3. **Expose a public, read-only auth configuration endpoint.** Return only the Google web client ID (which is public by design); never expose a client secret. Pass the ID through the production Compose environment and `.env.production.example`.
4. **Keep the ID token in frontend memory and add it through an HTTP interceptor.** On reload, require a fresh sign-in rather than persisting a bearer credential in local storage. Development bypass continues to authenticate `/identity/me` without a token.
5. **Fail closed in the UI.** A 401 clears the current identity and token; no synthetic user is used. Unauthenticated users see the sign-in/configuration view, not the main shell.

## Risks / Trade-offs

- **Google client ID is absent in deployment configuration.** Forward `GOOGLE_CLIENT_ID`; show a clear configuration error if absent, and include it in the server environment setup instructions.
- **Google token verification needs outbound access to Google's signing keys.** Use the supported verifier's cached public-key handling and cover validation failures in API tests.
- **ID token is lost on page reload.** Ask the operator to sign in again; this avoids durable browser storage of bearer credentials.
- **Google SDK may not load due network/content blocking.** Show a retryable sign-in error and do not open the protected application shell.

## Migration Plan

No data migration is needed. Configure the public web client ID in the server's uncommitted production environment, deploy through the normal container-release workflow, then validate Google sign-in and channel creation in the browser. Rollback is the previous immutable image tag; production remains protected and does not fall back to development auth.
