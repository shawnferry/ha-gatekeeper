import assert from "node:assert/strict";
import test from "node:test";
import type { TokenPermission } from "../api.js";
import { buildAccessReport } from "./accessReport.js";

test("builds a per-entity service matrix and overall totals", () => {
  const permissions: TokenPermission[] = [
    {
      kind: "service",
      domain: "light",
      services: ["turn_on"],
      entityIds: ["light.kitchen"]
    },
    {
      kind: "service",
      domain: "light",
      services: ["turn_off"],
      entityIds: ["light.kitchen", "light.entry"]
    },
    {
      kind: "service",
      domain: "script",
      services: ["turn_on"],
      entityIds: [],
      allowNoEntity: true
    },
    {
      kind: "state",
      entityIds: ["sensor.outdoor_temperature", "sensor.outdoor_temperature"]
    }
  ];

  assert.deepEqual(buildAccessReport(permissions), {
    domains: [
      {
        domain: "light",
        services: ["turn_off", "turn_on"],
        noEntityServices: [],
        entities: [
          { entityId: "light.entry", services: ["turn_off"] },
          { entityId: "light.kitchen", services: ["turn_off", "turn_on"] }
        ]
      },
      {
        domain: "script",
        services: ["turn_on"],
        noEntityServices: ["turn_on"],
        entities: []
      }
    ],
    stateReads: ["sensor.outdoor_temperature"],
    totals: {
      domains: 2,
      services: 3,
      entities: 2,
      stateReads: 1
    }
  });
});

test("merges duplicate permissions without duplicating matrix cells", () => {
  const report = buildAccessReport([
    {
      kind: "service",
      domain: "switch",
      services: ["turn_on", "turn_on"],
      entityIds: ["switch.a", "switch.a"]
    },
    {
      kind: "service",
      domain: "switch",
      services: ["turn_on", "turn_off"],
      entityIds: ["switch.a", "switch.b"]
    }
  ]);

  assert.deepEqual(report.domains[0], {
    domain: "switch",
    services: ["turn_off", "turn_on"],
    noEntityServices: [],
    entities: [
      { entityId: "switch.a", services: ["turn_off", "turn_on"] },
      { entityId: "switch.b", services: ["turn_off", "turn_on"] }
    ]
  });
  assert.equal(report.totals.services, 2);
  assert.equal(report.totals.entities, 2);
});
