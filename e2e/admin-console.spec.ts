import { expect, test } from "@playwright/test";

test("admin console loads and primary navigation responds", async ({ page }) => {
  await page.route("**/admin/me", (route) =>
    route.fulfill({ json: { ok: true, authenticated: true } }),
  );
  await page.route("**/admin/ha/entities", (route) =>
    route.fulfill({ json: { ok: true, entities: [], labels: [], labelsAvailable: false } }),
  );
  await page.route("**/admin/ha/services", (route) =>
    route.fulfill({ json: { ok: true, services: [] } }),
  );
  await page.route("**/admin/clients", (route) =>
    route.fulfill({ json: { ok: true, clients: [] } }),
  );
  await page.route("**/admin/audit-logs", (route) =>
    route.fulfill({ json: { ok: true, logs: [] } }),
  );

  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      const url = message.location().url;
      if (message.text().startsWith("Failed to load resource") && url.includes("/admin/ha/")) {
        return;
      }
      browserErrors.push(message.text());
    }
  });

  await page.goto("/");

  await expect(page).toHaveTitle(/ha-gatekeeper admin/i);
  await expect(page.getByRole("heading", { name: "ha-gatekeeper" })).toBeVisible();

  const passwordInput = page.getByLabel("Admin password");
  if (await passwordInput.isVisible()) {
    await passwordInput.fill(adminPassword);
    await page.getByRole("button", { name: "Log in" }).click();
  }

  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Create scoped access", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Tokens" }).click();
  await expect(page.getByRole("heading", { name: "Tokens", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Activity" }).click();
  await expect(page.getByRole("heading", { name: "Activity", exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Dark mode|Light mode/ }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  expect(browserErrors).toEqual([]);
});
