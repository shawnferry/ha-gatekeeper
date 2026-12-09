# Changelog

## 0.3.4

- The zero-entity domain preview can now add an entity-less service group with
  explicitly selected services.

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

## 0.3.1

- Service-control bulk add now filters out domains without service actions and
  offers to remove already-selected read-only entities, so selecting sensors no
  longer blocks controllable domains.

## 0.3.0

- Admin entity picker now supports text/`*`/`?` matching, domain and label filters,
  multi-select, and select-all actions that store concrete entity IDs only.
- Admin entity catalog now reads Home Assistant labels from the registry and shows
  direct and inherited (device/area) labels.
- Permission validation now rejects wildcard or non-canonical entity IDs such as
  `all`, `*`, and `light.*`. Existing rows with those values are ignored until the
  token permissions are edited and saved again.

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
