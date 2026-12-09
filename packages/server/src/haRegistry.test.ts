import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEntityCatalog,
  haRegistryWebSocketUrl,
  normalizeRegistrySnapshot
} from "./haRegistry.js";

test("derives the add-on registry websocket URL from the supervisor base URL", () => {
  assert.equal(
    haRegistryWebSocketUrl("http://supervisor/core", true),
    "ws://supervisor/core/websocket"
  );
});

test("derives the standalone registry websocket URL from the Home Assistant base URL", () => {
  assert.equal(
    haRegistryWebSocketUrl("https://homeassistant.local:8123/", false),
    "wss://homeassistant.local:8123/api/websocket"
  );
});

test("normalizes raw registry lists and ignores malformed entries", () => {
  const snapshot = normalizeRegistrySnapshot({
    labels: [
      { label_id: "guest", name: "Guest" },
      { label_id: "energy" },
      { name: "Missing id" }
    ],
    entities: [
      {
        entity_id: "light.kitchen",
        name: "Kitchen Light",
        labels: ["guest", "guest"],
        device_id: "device_1",
        area_id: "kitchen"
      },
      { entity_id: "sensor.outdoor", original_name: "Outdoor", labels: [] }
    ],
    devices: [{ id: "device_1", name: "Kitchen", labels: ["energy"], area_id: "kitchen" }],
    areas: [{ area_id: "kitchen", name: "Kitchen", labels: ["ground_floor"] }]
  });

  assert.deepEqual(snapshot.labels, [
    { labelId: "energy", name: "energy" },
    { labelId: "guest", name: "Guest" }
  ]);
  assert.deepEqual(snapshot.entities, [
    {
      entityId: "light.kitchen",
      name: "Kitchen Light",
      labels: ["guest"],
      deviceId: "device_1",
      areaId: "kitchen"
    },
    {
      entityId: "sensor.outdoor",
      name: "Outdoor",
      labels: [],
      deviceId: null,
      areaId: null
    }
  ]);
  assert.deepEqual(snapshot.devices, [
    { id: "device_1", name: "Kitchen", labels: ["energy"], areaId: "kitchen" }
  ]);
  assert.deepEqual(snapshot.areas, [
    { areaId: "kitchen", name: "Kitchen", labels: ["ground_floor"] }
  ]);
});

test("builds a catalog with direct, device, and area labels applied to entities", () => {
  const snapshot = normalizeRegistrySnapshot({
    labels: [
      { label_id: "guest", name: "Guest" },
      { label_id: "energy", name: "Energy" },
      { label_id: "ground_floor", name: "Ground floor" }
    ],
    entities: [
      {
        entity_id: "light.kitchen",
        name: "Kitchen registry name",
        labels: ["guest"],
        device_id: "device_1",
        area_id: null
      },
      {
        entity_id: "sensor.no_state",
        name: "No state sensor",
        labels: [],
        device_id: null,
        area_id: null
      }
    ],
    devices: [{ id: "device_1", name: "Kitchen", labels: ["energy"], area_id: "kitchen" }],
    areas: [{ area_id: "kitchen", labels: ["ground_floor"] }]
  });

  const catalog = buildEntityCatalog(
    [
      { entityId: "light.kitchen", domain: "light", name: "Kitchen" },
      { entityId: "sensor.state_only", domain: "sensor", name: "State only" }
    ],
    snapshot
  );

  assert.equal(catalog.labelsAvailable, true);
  assert.deepEqual(catalog.labels.map((label) => label.labelId), [
    "energy",
    "ground_floor",
    "guest"
  ]);

  const kitchen = catalog.entities.find((entity) => entity.entityId === "light.kitchen");
  assert.deepEqual(kitchen, {
    entityId: "light.kitchen",
    domain: "light",
    name: "Kitchen",
    stateAvailable: true,
    directLabelIds: ["guest"],
    effectiveLabelIds: ["guest", "energy", "ground_floor"]
  });

  const noState = catalog.entities.find((entity) => entity.entityId === "sensor.no_state");
  assert.equal(noState?.stateAvailable, false);
  assert.deepEqual(noState?.effectiveLabelIds, []);

  const stateOnly = catalog.entities.find((entity) => entity.entityId === "sensor.state_only");
  assert.equal(stateOnly?.stateAvailable, true);
  assert.deepEqual(stateOnly?.effectiveLabelIds, []);
});

test("falls back to state-only catalog entries when the registry is unavailable", () => {
  const catalog = buildEntityCatalog(
    [{ entityId: "light.kitchen", domain: "light", name: "Kitchen" }],
    null
  );

  assert.deepEqual(catalog, {
    entities: [
      {
        entityId: "light.kitchen",
        domain: "light",
        name: "Kitchen",
        stateAvailable: true,
        directLabelIds: [],
        effectiveLabelIds: []
      }
    ],
    labels: [],
    labelsAvailable: false
  });
});
