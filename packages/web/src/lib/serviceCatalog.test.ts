import assert from "node:assert/strict";
import test from "node:test";
import {
  commonServicesForDomains,
  hasServiceActions,
  servicesForDomain
} from "./serviceCatalog.js";

const services = [
  { domain: "light", services: ["turn_on", "turn_off", "toggle"] },
  { domain: "switch", services: ["turn_on", "turn_off"] },
  { domain: "fan", services: ["turn_on", "turn_off", "toggle"] }
];

test("returns the intersection of services common to every selected domain", () => {
  assert.deepEqual(commonServicesForDomains(["light", "switch", "fan"], services), [
    "turn_on",
    "turn_off"
  ]);
});

test("returns an empty common set when the selected domains share no services", () => {
  assert.deepEqual(
    commonServicesForDomains(["light", "script"], [
      { domain: "light", services: ["turn_on"] },
      { domain: "script", services: ["reload"] }
    ]),
    []
  );
});

test("falls back to known domain defaults when the service catalog has no entry", () => {
  assert.deepEqual(servicesForDomain("cover", []), [
    "open_cover",
    "close_cover",
    "stop_cover"
  ]);
});

test("identifies domains that can be used for service control", () => {
  assert.equal(hasServiceActions("switch", services), true);
  assert.equal(hasServiceActions("cover", services), true);
  assert.equal(hasServiceActions("sensor", services), false);
  assert.equal(hasServiceActions("binary_sensor", services), false);
});
