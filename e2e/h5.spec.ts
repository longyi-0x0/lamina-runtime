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

  test("creates multiple independent terminals and moves one to the bottom", async ({ page }) => {
    await page.getByTestId("open-terminal").click();
    await page.getByTestId("open-terminal").click();
    await expect(page.locator("#tools-stack")).toHaveText("2");
    await page.getByTestId("move-terminal").click();
    await expect(page.locator("#tools-stack")).toHaveText("1");
    await expect(page.locator("#main-stack")).toHaveText("2");
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
    await expect(page.locator("[data-region='main'] > [data-active='true']")).toHaveCount(1);
    await expect(page.locator("[data-region='main'] > [data-active='false']")).toHaveCount(1);
  });

  test("destroys and recreates the singleton editor", async ({ page }) => {
    await page.getByTestId("open-editor").click();
    await page.getByTestId("destroy-editor").click();
    await expect(page.locator("[data-testid='editor-surface']")).toHaveCount(0);
    await page.getByTestId("open-editor").click();
    await expect(page.locator("[data-testid='editor-surface']")).toBeVisible();
  });

  test("brings the editor back to the front after opening a detail", async ({ page }) => {
    await page.getByTestId("open-editor").click();
    await page.getByTestId("move-editor").click();
    await page.getByTestId("open-detail").click();
    await expect(page.locator("[data-testid='detail-surface']")).toBeVisible();
    await page.getByTestId("bring-editor-front").click();
    await expect(page.locator("[data-testid='editor-surface']")).toBeVisible();
    await expect(page.locator("[data-testid='detail-surface']")).toBeHidden();
  });

  test("keeps the main layer visible under a translucent sheet overlay", async ({ page }) => {
    await page.getByTestId("open-sheet").click();
    await expect(page.locator("[data-testid='sheet-surface']")).toBeVisible();
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
    await expect(page.locator("[data-region='main'] > [data-active='true']")).toHaveCount(1);
    await page.getByTestId("close-sheet").click();
    await expect(page.locator("[data-testid='sheet-surface']")).toHaveCount(0);
    await expect(page.locator("[data-testid='home-surface']")).toBeVisible();
  });
});
