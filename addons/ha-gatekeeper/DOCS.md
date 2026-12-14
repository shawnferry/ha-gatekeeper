# HA Gatekeeper Add-on Documentation

## Installation

1. In Home Assistant, open **Settings > Add-ons > Add-on Store**.
1. Open the add-on store menu and add this repository URL:

   ```text
   https://github.com/wookingwoo/ha-gatekeeper
   ```

1. Install **HA Gatekeeper**.
1. Start the add-on.
1. Open the web UI from the add-on page.

The add-on can be installed once the GHCR image for version `0.3.0` has been published by the release workflow. A branch containing the add-on files is not enough by itself if `ghcr.io/wookingwoo/ha-gatekeeper:0.3.0` has not been published yet.

## Home Assistant Authentication

In add-on mode, HA Gatekeeper uses the Home Assistant Supervisor API proxy and the add-on-provided `SUPERVISOR_TOKEN`. You do not need to create or paste a Home Assistant long-lived access token.

HA Gatekeeper stores its own generated secrets and SQLite database under `/data`. Home Assistant includes add-on `/data` storage in add-on backups.

## Admin UI

The admin UI runs through Home Assistant Ingress. Open it from the HA Gatekeeper add-on page in Home Assistant.

Use the admin UI to:

- Create Gatekeeper bearer tokens.
- Limit each token to selected service calls and state reads.
- Find entities with text/`*`/`?` search, domain filters, and label filters; add current matches as concrete IDs with **Select all**.
- Use **Find entities across domains** to add selected entities as state reads or service control. Existing domain groups retain their services; choose services for new groups.
- Review existing selections and inspect or exclude entities per domain before adding.
- Open a token's access report to inspect its service/entity matrix.
- Rotate, disable, or delete tokens.
- Review the audit log.
- Download an agent setup bundle for a token.

**Select all** stores the concrete entity IDs that currently match. It does not create a wildcard rule, so entities added later are not included automatically. Labels filter the picker only; label targets are still rejected by the public API.

Label filtering reads Home Assistant's label, entity, device, and area registries over the WebSocket API. Entity labels and inherited device/area labels can filter the list, but are not permission grants. If the registry connection is unavailable, exact entity selection still works and label filtering is disabled.

Service-control permissions apply each selected service to every selected entity in that domain group. Domains without service actions are excluded from service-control bulk selection; they can still be selected for state reads. For intentionally entity-less services, preview a domain with no entities and explicitly choose the allowed services. Empty or incomplete groups are ignored when saving. The Tokens view's access report shows domain-level services, per-entity service access, state reads, and any entity-less services.

The agent setup bundle contains endpoint details, allowed capabilities, example requests, and optional token material depending on the bundle settings. Share it only with the agent or operator that should receive that token.

## Public Gatekeeper API

The public Gatekeeper API is disabled by default in add-on mode. With the default settings, the admin UI remains available through Ingress, but direct LAN calls to `/api/*` are rejected.

To enable direct access for external LAN agents:

1. In the add-on configuration, set `expose_api` to `true`.
1. In the add-on **Network** section, map container port `8080/tcp` to a host port (defaults to `4283`).
1. Restart the add-on.
1. Create or select a Gatekeeper token in the admin UI.
1. When downloading an agent setup bundle through Ingress, set **Gatekeeper API base URL** to the mapped LAN API URL, such as `http://homeassistant.local:4283`.
1. Configure the agent to use the add-on host and mapped port with the generated Gatekeeper bearer token.

Supported public API endpoints:

- `GET /api/capabilities`
- `POST /api/services/:domain/:service`
- `GET /api/states/:entityId`

Every public API request still requires `Authorization: Bearer <GATEKEEPER_TOKEN>`. HA Gatekeeper checks the token status and matching permission before forwarding service calls or state reads to Home Assistant. Wildcard targets such as `all` or `light.*` are rejected; send concrete entity IDs.

Interactive Swagger/OpenAPI docs for these endpoints are served at `/api/documentation` on the same mapped LAN port (e.g. `http://homeassistant.local:4283/api/documentation`), whenever the API itself is reachable. The docs need no separate login -- the route shapes are already public in this open-source repo -- but every request the UI sends still needs a valid bearer token via its **Authorize** button.

## Security Notes

- Keep the public API port disabled unless a trusted LAN agent needs it.
- Share only Gatekeeper-issued bearer tokens with agents, never Home Assistant credentials.
- Give each token the smallest service and entity permissions it needs.
- Rotate or delete tokens when an agent is retired, compromised, or no longer needs access.
- Treat downloaded agent setup bundles as sensitive if they include a live token.
