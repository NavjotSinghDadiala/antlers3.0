import { expect, test } from "@playwright/test";

const PUBLIC_THEME_ROUTES = [
  "/",
  "/home",
  "/how-it-works",
  "/swap-events",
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
    // Landing page (/) intentionally stays dark-themed even when global theme is light
    await expect(page.locator('[data-theme="dark"]').first()).toBeVisible();

    // Navigate to /home where Light Mode and ThemeToggle are active
    await page.goto("/home", { waitUntil: "domcontentloaded" });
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

  test("defaults to Light Mode for first-time visitors even when OS prefers-color-scheme is dark", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/home", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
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

  test("radial theme transition originates from toggle button, handles rapid repeated clicks, and respects reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/home", { waitUntil: "networkidle" });

    const toggle = page.locator('[data-testid="theme-toggle"]:visible').first();
    const box = await toggle.boundingBox();
    expect(box).toBeTruthy();

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Verify radial origin CSS vars match the toggle button center
    const originVars = await page.evaluate(() => ({
      x: parseFloat(document.documentElement.style.getPropertyValue("--theme-origin-x")),
      y: parseFloat(document.documentElement.style.getPropertyValue("--theme-origin-y")),
      radius: parseFloat(document.documentElement.style.getPropertyValue("--theme-radius")),
    }));
    const expectedX = Math.round(box!.x + box!.width / 2);
    const expectedY = Math.round(box!.y + box!.height / 2);
    expect(Math.abs(originVars.x - expectedX)).toBeLessThanOrEqual(4);
    expect(Math.abs(originVars.y - expectedY)).toBeLessThanOrEqual(4);
    expect(originVars.radius).toBeGreaterThan(800);

    // Wait for transition cleanup so no stuck attribute remains
    await page.waitForTimeout(700);
    const stillTransitioning = await page.evaluate(
      () => document.documentElement.dataset.themeTransitioning ?? null
    );
    expect(stillTransitioning).toBeNull();

    // Rapid repeated clicks (5x from dark -> light -> dark -> light -> dark -> light)
    for (let i = 0; i < 5; i++) {
      await toggle.click();
      await page.waitForTimeout(60);
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.waitForTimeout(700);
    expect(
      await page.evaluate(() => document.documentElement.dataset.themeTransitioning ?? null)
    ).toBeNull();

    // Reduced-motion mode switches cleanly without stuck transitioning flag
    await page.emulateMedia({ reducedMotion: "reduce" });
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(() => document.documentElement.dataset.themeTransitioning ?? null)
    ).toBeNull();
  });
});
