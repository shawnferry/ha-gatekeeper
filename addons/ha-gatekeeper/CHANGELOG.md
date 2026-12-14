# Changelog

<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
## Unreleased
=======
=======
=======
=======
## 0.3.4

- The zero-entity domain preview can now add an entity-less service group with
  explicitly selected services.

>>>>>>> a8baee0 (feat(web): add entity-less domain action to preview)
## 0.3.3

- Show the existing selection as an "N already selected" badge and restore the
  "Select all N matching" action label.
- Add per-domain **View** and **Exclude** actions in the cross-domain bulk review;
  scope per-domain clear actions to the currently shown/filtered entities.
- Preview domains with no entities instead of adding empty groups, and add a
  **Remove empty domains** action. Empty or incomplete groups no longer block
  saving and are ignored when the token is saved.
- Condense the cross-domain entry point to **Find entities** and fix the sidebar
  button layout.

>>>>>>> 32c6613 (fix(web): refine selection review and empty-domain handling)
## 0.3.2

- Clarified selection counts with total selected versus matching entities, and
  changed the bulk action to "Add N matching to selection".
- Added a **Selected only** filter for reviewing and editing existing entity
  selections.
- Added per-domain clear/remove actions in the entity picker and cross-domain
  bulk review.
- Clarified that service permissions apply to the whole domain group.
- Added an access report with per-domain entity × service tables, and included
  the same permission matrix in `AGENT_USAGE.md`.

>>>>>>> 750989b (feat(web): improve selection review and add access report)
## 0.3.1

- Service-control bulk add now filters out domains without service actions and
  offers to remove already-selected read-only entities, so selecting sensors no
  longer blocks controllable domains.

=======
>>>>>>> a15bd5b (docs(web): document bulk permission review)
## 0.3.0
>>>>>>> b37749a (fix(web): skip read-only domains in service-control bulk add)

- Added registry-backed entity search with domain and label filters; selecting matches stores concrete entity IDs only, and labels remain filters rather than permission grants.
- Added cross-domain bulk selection and review for state reads and service control, including selected-only review, per-domain actions, and handling for read-only domains.
- Added an access report showing the effective per-domain service/entity matrix, state reads, and explicitly allowed entity-less services.
- Added zero-entity domain previews for selecting entity-less services. Empty and incomplete groups are ignored when saving.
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
