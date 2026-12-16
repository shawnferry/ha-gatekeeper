# Changelog

## Unreleased

- Added registry-backed entity search with text/wildcard, domain, and label filters; selected matches remain concrete entity IDs.
- Added cross-domain selection for state reads and service control, with shared-service review and per-domain inspection, exclusion, and clear actions.
- Excluded read-only domains from service-control groups and added previews for zero-entity domains with explicitly selected entity-less services.
- Empty or incomplete permission groups are ignored when saving and can be removed from the editor.
- Added an access report showing the effective per-domain service/entity matrix, state reads, and explicitly allowed entity-less services.
- Rejected wildcard and non-canonical entity IDs in permission rules; existing invalid rows are ignored until permissions are edited and saved again.

## 0.3.0

- Redesigned the admin console while keeping the original slate-and-teal light and dark themes and
  the top navigation, on desktop and mobile.
- Token creation is now a two-step flow: configure the services and entities, then review the exact
  scope before issuing a key. Setup selections are preserved between the two steps, and failed
  permission drafts are kept.
- Added an explicit domain picker and collapsed the advanced entity-less access options.
- Added token name and prefix search with status filters, activity search with result filters, and
  loading, error, and empty states.
- Token rotation now asks for confirmation, and clipboard feedback stays correct across rotation.
- Bundled Inter locally (with its license) for consistent typography, with larger labels and controls.
- Improved accessibility and mobile behavior: keyboard focus handling, dialog semantics, reduced
  motion support, fixed setup actions that respect the device safe area, compact activity entries with
  expandable details, and wrapping of long token names and IPv6 addresses.
- Matched the 80-character token name limit with the API and fixed the generated empty-body examples
  for explicitly permitted entity-less calls.
- Documented the `develop` branching model and version rules in `CONTRIBUTING.md`.

## 0.2.0

- Fixed a duplicated `/api` path segment when calling the Home Assistant Core API through the
  Supervisor proxy in add-on mode, which caused entities and services to fail to load.
- Defaulted the optional LAN agent API host port to `4283` instead of leaving it unmapped, and
  fixed the dashboard's agent bundle download to suggest that port instead of the old `8080`.
- Added interactive Swagger/OpenAPI docs for the public Gatekeeper API at `/api/documentation`,
  reachable under the same conditions as the API itself.
- Marked the add-on as stable so it's visible in the add-on store without Advanced Mode.

## 0.1.0

- Initial custom Home Assistant add-on packaging.
- Added Home Assistant Ingress UI support.
- Added Supervisor API mode using the add-on `SUPERVISOR_TOKEN`.
- Persisted generated secrets and SQLite data under `/data`.
- Added optional public Gatekeeper API exposure for trusted LAN agents.
- Added GHCR image publishing workflow for add-on releases.
