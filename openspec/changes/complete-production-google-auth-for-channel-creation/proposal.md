## Why

The deployed channel form is visible because the frontend invents a local SYSTEM_OWNER profile when `/identity/me` fails, but the protected channel API rejects the unauthenticated save with HTTP 401. Production needs a real, invitation-only Google sign-in flow so an authorized operator can use channel management and the rest of the PWA safely.

## What Changes

- Add a Google sign-in entry point for production and send its ID token as a bearer token to API requests.
- Verify Google ID tokens on the API, including issuer, signature, expiry, and configured audience, before resolving invited users and roles.
- Remove the frontend's fabricated GOD profile on API failure and show a clear sign-in or configuration state instead of exposing protected UI as authenticated.
- Expose only the public Google web client ID needed by Google Identity Services and pass its configuration into the production API container without committing credentials.
- Preserve the existing development-only bypass and prove authenticated channel creation plus unauthenticated and uninvited denial.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `identity-access`: require a real, verified Google ID token for production sessions and bearer-authenticated API calls.

## Impact

- Angular authentication state, sign-in UI, and HTTP authorization header handling.
- .NET Google ID token verification, identity resolution, and anonymous public authentication configuration.
- Production container environment configuration and example environment file.
- Identity/API authorization tests, frontend auth tests, and human sign-in/channel-create verification.
- No database schema or production-data migration.
