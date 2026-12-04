## Why

The deployed PWA can render the channel registry, but its production bundle calls `localhost:5027` from the operator's browser, so creating a channel through the server address fails. The failed request is also not shown in the form, making an integration failure look like an unresponsive button.

## What Changes

- Route PWA API calls through the same-origin `/api` path supported by the development proxy and the deployed Nginx reverse proxy.
- Show successful channel creation in the registry and display a safe, actionable error when the API rejects creation.
- Add a browser E2E flow that exercises channel creation and duplicate-slug rejection through a production-built web container, Nginx, and a real API process in an isolated test environment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `channel-management`: channel creation through the deployed PWA must reach the authorized API, confirm success, and surface rejected requests.

## Impact

- Angular environment API base paths and channel registry save handling.
- Container-shaped E2E configuration and GitHub Actions validation workflow.
- No API contract, database schema, production CORS policy, or production data changes.
