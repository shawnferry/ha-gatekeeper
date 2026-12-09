import assert from "node:assert/strict";
import test from "node:test";
import { tokenPermissionSchema } from "./schemas.js";

test("accepts concrete entity IDs in permission rules", () => {
  const parsed = tokenPermissionSchema.safeParse({
    kind: "service",
    domain: "light",
    services: ["turn_on"],
    entityIds: ["light.kitchen"],
    allowNoEntity: false
  });

  assert.equal(parsed.success, true);
});

for (const entityId of ["all", "*", "light.*", "light.kitchen*", "Light.Kitchen"]) {
  test(`rejects wildcard or non-canonical entity ID ${entityId}`, () => {
    const parsed = tokenPermissionSchema.safeParse({
      kind: "state",
      entityIds: [entityId]
    });

    assert.equal(parsed.success, false);
  });
}
