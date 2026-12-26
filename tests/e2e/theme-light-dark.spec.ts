import { expect, test } from "@playwright/test";

const PUBLIC_THEME_ROUTES = [
  "/",
  "/home",
  "/what-we-offer",
  "/how-it-works",
  "/community",
  "/swap-events",
  "/blog",
  "/games",
  "/games/mystery-box",
  "/signin",
];

test.describe("Light & Dark Theme Architecture Regression Suite", () => {
  test("respects system light preference by default, toggles cleanly to dark, and persists across reload and navigation", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Light mode body background should be predominantly white/light
    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toMatch(/rgb\(255,\s*255,\s*255\)|rgb\(248,\s*248,\s*242\)/);

    // Toggle to Dark Mode
    await page.locator('[data-testid="theme-toggle"]:visible').first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    const storedAfterToggle = await page.evaluate(() =>
      window.localStorage.getItem("antlers_theme")
    );
    expect(storedAfterToggle).toBe("dark");

    // Reload and verify dark mode persists immediately without reverting
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(darkBg).toBe("rgb(18, 15, 13)");

    // Navigate to /home and /games/mystery-box and confirm dark theme persists
    await page.goto("/home", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Toggle back to Light Mode on /home
    await page.locator('[data-testid="theme-toggle"]:visible').first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(errors).toEqual([]);
  });

  test("respects prefers-color-scheme: dark for first-time visitors without saved preference", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/home", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("all public routes render cleanly in Light Mode with zero uncaught errors and zero horizontal overflow on mobile", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize({ width: 390, height: 844 });

    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    for (const route of PUBLIC_THEME_ROUTES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Route ${route} should return 200`).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `Route ${route} should have zero mobile overflow in light mode`).toBeLessThanOrEqual(1);
    }

    expect(errors).toEqual([]);
  });
});
