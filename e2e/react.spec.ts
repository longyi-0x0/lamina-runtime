import { expect, test } from "@playwright/test";

test.describe("React scenario lab", () => {
  test("keeps the previous screen mounted and opens an overlay", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("home-surface")).toBeVisible();
    await page.getByTestId("open-detail").click();
    await expect(page.getByTestId("detail-surface")).toBeVisible();
    await expect(page.getByTestId("home-surface")).toHaveCount(1);
    await page.getByTestId("open-overlay").click();
    await expect(page.getByTestId("overlay-surface")).toBeVisible();
    await page.getByTestId("close-overlay").click();
    await expect(page.getByTestId("overlay-surface")).toHaveCount(0);
    await page.getByTestId("close-detail").click();
    await expect(page.getByTestId("home-surface")).toBeVisible();
  });

  test("navigates a nested Region inside the detail layer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("home-surface")).toBeVisible();
    await page.getByTestId("open-detail").click();
    await expect(page.getByTestId("detail-content")).toBeVisible();
    await page.getByTestId("open-files").click();
    await expect(page.getByTestId("files-content")).toBeVisible();
    await page.getByTestId("close-files").click();
    await expect(page.getByTestId("open-files")).toBeVisible();
  });
});
