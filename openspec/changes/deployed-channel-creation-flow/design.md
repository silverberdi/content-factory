## Context

The production Angular build currently embeds an absolute loopback API URL. The deployed browser therefore calls the operator device's loopback address, while the web container's Nginx already exposes a same-origin `/api/` reverse proxy to the API service. Channel creation also discards HTTP errors in the page component, so an API rejection closes no loop for the operator.

## Goals / Non-Goals

**Goals:**
- Use the existing `/api` proxy path in production and development builds.
- Keep channel-management authorization in the API and preserve the deployed container's internal service boundary.
- Give the operator visible success and failure outcomes for channel create/update.
- Prove the deployed routing shape and channel create/conflict flow with a browser against the production web image, Nginx, the API process, and an isolated PostgreSQL database.

**Non-Goals:**
- Expanding CORS to allow the LAN IP or arbitrary origins.
- Changing authentication/authorization, channel domain rules, schema, production data, or deployment topology.
- Adding a post-deployment operation against production data.

## Decisions

1. **Use a same-origin API base path.** Set both Angular environment API bases to `/api`. `ng serve` already proxies `/api` to the local API, and the production Nginx configuration already proxies `/api/` to the `api` service. This works for both the LAN address and canonical hostnames without adding CORS exceptions.
2. **Keep channel persistence authoritative in the API.** The frontend will close and refresh the registry only on a successful response. On failure it will keep the drawer open and render the API's user-safe `error` field or a generic localized fallback; it will not expose transport or exception details. Save state uses Angular signals so asynchronous HTTP results update the view. Do not infer success from the click or optimistically insert a channel.
3. **Exercise the production serving boundary in CI.** Add an isolated Docker Compose test stack using the repository's web and API Dockerfiles and a disposable PostgreSQL service. Run the focused Playwright create and duplicate-slug flows against the web container's exposed port. Configure the API for Development + development-bypass only inside this throwaway test stack; it must not reuse production credentials or databases. Tear down the stack even when tests fail.
4. **Do not modify CORS or Nginx.** Nginx already proxies `/api/`; same-origin browser requests need no CORS permission. Existing CORS restrictions continue to protect direct API access.

## Risks / Trade-offs

- **Risk:** Production-shaped browser tests can leave containers running after a failed CI step. → Use an unconditional workflow cleanup step and no persistent volumes.
- **Risk:** The in-memory development authentication scheme could be misapplied to a deployed environment. → Scope it only to the explicit test Compose file, bind the web port to loopback in CI, and keep the production compose auth mode unchanged.
- **Risk:** Backend error payload shapes vary. → Extract only known user-safe `error`/`message` fields and use a generic fallback; do not display stack traces.
