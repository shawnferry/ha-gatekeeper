import { expect, type Page, test } from "@playwright/test";

const client = {
  id: "client_1",
  name: "Living Room Agent",
  status: "active" as const,
  apiKeyPrefix: "hgk_1234",
  createdAt: "2026-05-22T00:00:00.000Z",
  permissions: [
    {
      kind: "service" as const,
      domain: "light",
      services: ["turn_on", "turn_off"],
      entityIds: ["light.living_room"],
      allowNoEntity: false,
    },
    {
      kind: "state" as const,
<<<<<<< HEAD
      entityIds: ["sensor.living_room_temperature"],
    },
  ],
=======
      entityIds: ["sensor.living_room_temperature"]
    },
    {
      kind: "service" as const,
      domain: "script",
      services: ["turn_on"],
      entityIds: [],
      allowNoEntity: true
    }
  ]
>>>>>>> a15bd5b (docs(web): document bulk permission review)
};

async function mockAdminApi(page: Page): Promise<void> {
  await page.route("**/admin/me", async (route) => {
    await route.fulfill({ json: { ok: true, authenticated: true } });
  });
  await page.route("**/admin/clients", async (route) => {
    await route.fulfill({ json: { ok: true, clients: [client] } });
  });
  await page.route("**/admin/audit-logs", async (route) => {
    await route.fulfill({ json: { ok: true, logs: [] } });
  });
  await page.route("**/admin/ha/services", async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        services: [
          { domain: "light", services: ["turn_on", "turn_off", "toggle"] },
        ],
      },
    });
  });
  await page.route("**/admin/ha/entities", async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        entities: [
          {
            entityId: "light.living_room",
            domain: "light",
            name: "Living Room",
          },
          {
            entityId: "sensor.living_room_temperature",
            domain: "sensor",
            name: "Living Room Temperature",
          },
        ],
      },
    });
  });
  await page.route("**/admin/quick-setup", async (route) => {
    await route.fulfill({
      json: { ok: true, client, apiKey: "hgk_live_secret" },
    });
  });
}

<<<<<<< HEAD
=======

test("label search adds only the currently matching concrete service entity", async ({ page }) => {
  await mockAdminApi(page);

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Create scoped access", exact: true })
  ).toBeVisible();
  await page.getByRole("button", { name: "Find entities across domains" }).click();
  await page.getByLabel("Add label filter").selectOption("guest");

  const addMatching = page.getByRole("button", { name: "Select all 1 matching" });
  await expect(addMatching).toBeEnabled();
  await addMatching.click();
  await page.getByRole("radio", { name: /Service control/ }).check();
  await page.getByRole("button", { name: "Add 1 entity across 1 domain" }).click();

  await expect(page.getByRole("button", { name: "light 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Living Room" })).toBeVisible();
});

>>>>>>> a15bd5b (docs(web): document bulk permission review)
test("issued token can download an agent setup bundle and opt into live-token warning", async ({
  page,
}) => {
  await mockAdminApi(page);

  await page.goto("/");
  await expect(
<<<<<<< HEAD
    page.getByRole("heading", { name: "Create scoped access", exact: true }),
=======
    page.getByRole("heading", { name: "Create scoped access", exact: true })
>>>>>>> a15bd5b (docs(web): document bulk permission review)
  ).toBeVisible();

  await page.getByRole("button", { name: "Select entities" }).click();
  await page.getByRole("button", { name: /Living Room/ }).click();
  await page.keyboard.press("Escape");

  await page.getByLabel("Token name").fill("Living Room Agent");
  await page
    .getByRole("button", { name: "Review access", exact: true })
    .click();
  await page.getByRole("button", { name: "Issue token" }).click();
  await expect(
    page.getByRole("heading", { name: "Token issued", exact: true }),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download agent setup bundle" })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "ha-gatekeeper-agent-bundle-living-room-agent.zip",
  );

  await page.getByLabel("Include bearer token in bundle").check();
  await expect(
    page.getByText("This bundle contains a live bearer token"),
  ).toBeVisible();
});

<<<<<<< HEAD
test("tokens list downloads placeholder-only agent bundle", async ({
  page,
}) => {
=======
test("token access report shows service and state permissions", async ({ page }) => {
  await mockAdminApi(page);

  await page.goto("/");
  await page.getByRole("button", { name: "Tokens" }).click();
  await page.getByRole("button", { name: "Report" }).click();

  await expect(page.getByRole("heading", { name: "Access report: Living Room Agent" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "turn_on" })).toBeVisible();
  await expect(page.getByText("light.living_room")).toBeVisible();
  await expect(page.getByText("sensor.living_room_temperature")).toBeVisible();
  await expect(page.getByText(/Entity-less calls allowed:.*turn_on/)).toBeVisible();
});

test("tokens list downloads placeholder-only agent bundle", async ({ page }) => {
>>>>>>> a15bd5b (docs(web): document bulk permission review)
  await mockAdminApi(page);

  await page.goto("/");
  await page.getByRole("button", { name: "Tokens" }).click();
  await expect(
    page.getByRole("heading", { name: "Tokens", exact: true }),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download bundle for Living Room Agent" })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "ha-gatekeeper-agent-bundle-living-room-agent.zip",
  );
});
