import { expect, test } from "@playwright/test";

test.describe("Mystery Box — Public Experience, Responsiveness & Access Guards", () => {
  test("Games page spotlights Mystery Box and navigates to /games/mystery-box", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/games", { waitUntil: "networkidle" });

    const spotlightLink = page
      .locator('a[href="/games/mystery-box"]')
      .first();
    await expect(spotlightLink).toBeVisible();
    await spotlightLink.click();

    await expect(page).toHaveURL(/\/games\/mystery-box$/);
    await expect(
      page.getByRole("heading", { level: 1 })
    ).toContainText(/Something wonderful is waiting for you/i);
    expect(consoleErrors).toEqual([]);
  });

  test("Mystery Box landing page has zero horizontal overflow across mobile, tablet, and desktop", async ({
    page,
  }) => {
    const viewports = [
      { width: 360, height: 780 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto("/games/mystery-box", { waitUntil: "networkidle" });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(
        overflow,
        `Unexpected horizontal overflow (${overflow}px) at ${vp.width}px`
      ).toBeLessThanOrEqual(2);
    }
  });

  test("Mystery Box FAQ accordion toggles interactively", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/games/mystery-box", { waitUntil: "networkidle" });

    const faqButton = page
      .getByRole("button", {
        name: /When do I find out who contributed my Mystery Box/i,
      })
      .first();
    await faqButton.scrollIntoViewIfNeeded();
    await expect(faqButton).toBeVisible();
    await faqButton.click();
    await expect(
      page.getByText(/strictly private on the server/i)
    ).toBeVisible();
  });

  test("Protected Mystery Box routes redirect unauthenticated visitors to /signin", async ({
    page,
  }) => {
    await page.goto("/games/mystery-box/sample-round/my-box", {
      waitUntil: "domcontentloaded",
    });
    await expect(page).toHaveURL(/\/signin/);

    await page.goto("/admin/mystery-box", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/signin/);
  });

  test("Mystery Box landing renders cleanly with prefers-reduced-motion enabled", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/games/mystery-box", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
  });
});
