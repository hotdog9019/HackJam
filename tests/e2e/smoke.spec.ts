import { expect, test } from "@playwright/test";

test("renders dashboard and project flow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "BUILD JAM 72" })).toBeVisible();
  await page.getByRole("link", { name: /Event/ }).first().click();
  await expect(page.getByRole("heading", { name: "BUILD JAM 72" })).toBeVisible();
  await page.goto("/projects/trust-loop");
  await expect(page.getByRole("heading", { name: "Trust Loop" })).toBeVisible();
});
