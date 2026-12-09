import assert from "node:assert/strict";
import test from "node:test";
import { filterEntities, groupEntitiesByDomain } from "./entityFilter.js";
import type { HaEntity } from "../api.js";

const entities: HaEntity[] = [
  {
    entityId: "light.kitchen_ceiling",
    domain: "light",
    name: "Kitchen Ceiling",
    effectiveLabelIds: ["guest", "downstairs"]
  },
  {
    entityId: "light.living_room_lamp",
    domain: "light",
    name: "Living Room Lamp",
    effectiveLabelIds: ["guest"]
  },
  {
    entityId: "switch.kitchen_kettle",
    domain: "switch",
    name: "Kitchen Kettle",
    effectiveLabelIds: ["downstairs"]
  },
  {
    entityId: "sensor.outdoor_temperature",
    domain: "sensor",
    name: "Outdoor Temperature",
    effectiveLabelIds: []
  }
];

const labelNames = new Map([
  ["guest", "Guest"],
  ["downstairs", "Downstairs"]
]);

test("filters by case-insensitive substring across entity ID and name", () => {
  assert.deepEqual(
    filterEntities(entities, { query: "kitchen", domain: "all", labelIds: [] }, labelNames).map(
      (entity) => entity.entityId
    ),
    ["light.kitchen_ceiling", "switch.kitchen_kettle"]
  );
});

test("filters by wildcard query", () => {
  assert.deepEqual(
    filterEntities(entities, { query: "light.*", domain: "all", labelIds: [] }, labelNames).map(
      (entity) => entity.entityId
    ),
    ["light.kitchen_ceiling", "light.living_room_lamp"]
  );
});

test("matches wildcard queries against label names", () => {
  assert.deepEqual(
    filterEntities(entities, { query: "down*", domain: "all", labelIds: [] }, labelNames).map(
      (entity) => entity.entityId
    ),
    ["light.kitchen_ceiling", "switch.kitchen_kettle"]
  );
});

test("filters by a single domain", () => {
  assert.deepEqual(
    filterEntities(entities, { query: "", domain: "switch", labelIds: [] }, labelNames).map(
      (entity) => entity.entityId
    ),
    ["switch.kitchen_kettle"]
  );
});

test("requires every selected label to be present", () => {
  assert.deepEqual(
    filterEntities(
      entities,
      { query: "", domain: "all", labelIds: ["guest", "downstairs"] },
      labelNames
    ).map((entity) => entity.entityId),
    ["light.kitchen_ceiling"]
  );
});

test("groups matching entities by domain", () => {
  assert.deepEqual(
    groupEntitiesByDomain(
      filterEntities(entities, { query: "kitchen", domain: "all", labelIds: [] }, labelNames)
    ).map((group) => [group.domain, group.entities.length]),
    [
      ["light", 1],
      ["switch", 1]
    ]
  );
});
