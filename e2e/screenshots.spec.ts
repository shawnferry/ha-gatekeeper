import { expect, test, type Page } from "@playwright/test";

async function mockAdmin(page: Page) {
  await page.route("**/admin/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const responses: Record<string, object> = {
      "/admin/me": { authenticated: true },
      "/admin/ha/entities": {
        entities: [
          { entityId: "light.living_room", domain: "light", name: "Living Room Light", stateAvailable: true, directLabelIds: ["guest"], effectiveLabelIds: ["guest"] },
          { entityId: "switch.living_room", domain: "switch", name: "Living Room Switch", stateAvailable: true, directLabelIds: ["guest"], effectiveLabelIds: ["guest"] },
          { entityId: "light.kitchen", domain: "light", name: "Kitchen", stateAvailable: true, directLabelIds: [], effectiveLabelIds: [] },
        ],
        labels: [{ labelId: "guest", name: "Guest" }],
        labelsAvailable: true,
      },
      "/admin/ha/services": {
        services: [
          { domain: "light", services: ["turn_on", "turn_off", "toggle"] },
          { domain: "switch", services: ["turn_on", "turn_off"] },
        ],
      },
      "/admin/clients": { clients: [] },
      "/admin/audit-logs": { logs: [] },
    };
    await route.fulfill({ json: { ok: true, ...responses[path] } });
  });
}

test("capture entity selection screenshots", async ({ page }) => {
  await mockAdmin(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Create scoped access" })).toBeVisible();

  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: "docs/assets/screenshot-entity-dark.png", fullPage: true });
  await page.getByRole("button", { name: "Light mode" }).click();

  await page.getByRole("button", { name: "Select entities", exact: true }).click();
  await page.getByRole("textbox", { name: "Search entities" }).fill("living*");
  await page.getByLabel("Add label filter").selectOption("guest");
  await page.screenshot({ path: "docs/assets/screenshot-basic-entity-filter.png", fullPage: true });
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Find entities across domains" }).click();
  const dialog = page.getByRole("dialog", { name: "Find entities across domains" });
  await dialog.getByLabel("Add label filter").selectOption("guest");
  await dialog.getByRole("button", { name: "Select all 2 matching", exact: true }).click();
  await dialog.getByRole("radio", { name: /Service control/ }).check();
  await expect(dialog.getByText("2 entities across 2 domains", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Add 2 entities across 2 domains" })).toBeEnabled();
  await page.screenshot({ path: "docs/assets/screenshot-cross-domain-control.png" });
  await dialog.getByRole("button", { name: "Close", exact: true }).click();

  await page.getByRole("button", { name: "Add domain", exact: true }).click();
  await page.getByRole("combobox", { name: "Add domain" }).fill("fan");
  await page.getByRole("option", { name: /fan/ }).click();
  await expect(page.getByRole("dialog", { name: "fan services" })).toBeVisible();
  await page.screenshot({ path: "docs/assets/screenshot-empty-domain.png" });
});
