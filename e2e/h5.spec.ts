import { expect, test } from "@playwright/test";

test.describe("H5 runtime lab", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
  });

  test("navigates through multiple local detail instances", async ({ page }) => {
    await page.getByTestId("open-detail").click();
    await expect(page.locator("[data-testid='detail-surface']:visible")).toBeVisible();
    await page.getByTestId("surface-open-another").click();
    await expect(page.locator("[data-testid='detail-surface']:visible")).toBeVisible();
    await expect(page.locator("#main-stack")).toHaveText("3");
    await page.locator("[data-testid='surface-back']:visible").click();
    await expect(page.locator("#main-stack")).toHaveText("2");
    await page.getByTestId("pop").click();
    await expect(page.locator("#main-stack")).toHaveText("1");
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
  });

  test("moves one singleton editor between regions", async ({ page }) => {
    await page.getByTestId("open-editor").click();
    await expect(page.locator("[data-testid='editor-surface']")).toBeVisible();
    await expect(page.locator("#tools-stack")).toHaveText("1");
    await page.getByTestId("move-editor").click();
    await expect(page.locator("#tools-stack")).toHaveText("0");
    await expect(page.locator("#main-stack")).toHaveText("2");
    await expect(page.locator("[data-testid='editor-surface']")).toBeVisible();
  });

  test("resets the scenario to a single home layer", async ({ page }) => {
    await page.getByTestId("open-detail").click();
    await page.getByTestId("open-editor").click();
    await page.getByTestId("reset").click();
    await expect(page.locator("#main-stack")).toHaveText("1");
    await expect(page.locator("#tools-stack")).toHaveText("0");
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
    await expect(page.locator("[data-testid='detail-surface']")).toHaveCount(0);
  });
});
