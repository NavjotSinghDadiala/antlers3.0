import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const ALL_TEN_VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-375", width: 375, height: 667 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-414", width: 414, height: 896 },
  { name: "mobile-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "tablet-1024", width: 1024, height: 768 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

const LANDSCAPE_VIEWPORTS = [
  { name: "mobile-landscape-844x390", width: 844, height: 390 },
  { name: "mobile-landscape-667x375", width: 667, height: 375 },
] as const;

const KEY_ROUTES = [
  "/",
  "/home",
  "/how-it-works",
  "/games",
  "/games/mystery-box",
  "/swap-events",
  "/signin",
] as const;

const SCREENSHOT_DIR = path.join(process.cwd(), "test-results", "mobile-audit");

test.describe("Complete Mobile Responsiveness & UX Audit (10 Viewports + Landscape + Touch)", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("Zero horizontal overflow across all 10 required viewports + mobile landscape", async ({
    page,
  }) => {
    const viewports = [...ALL_TEN_VIEWPORTS, ...LANDSCAPE_VIEWPORTS];
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of KEY_ROUTES) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(
          overflow,
          `Horizontal overflow (${overflow}px) on ${route} at ${vp.name} (${vp.width}x${vp.height})`
        ).toBeLessThanOrEqual(1);
      }
    }
  });

  test("Mobile header & drawer meet 44x44 touch targets, lock body scroll, and toggle Light/Dark cleanly at 320px and 390px", async ({
    page,
  }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/home", { waitUntil: "networkidle" });

      const menuBtn = page.getByRole("button", { name: /Open sidebar navigation/i });
      await expect(menuBtn).toBeVisible();
      const menuBox = await menuBtn.boundingBox();
      expect(menuBox?.width ?? 0, `Menu button width at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(menuBox?.height ?? 0, `Menu button height at ${width}px`).toBeGreaterThanOrEqual(44);

      const themeBtn = page.locator('[data-testid="theme-toggle"]:visible').first();
      const themeBox = await themeBtn.boundingBox();
      expect(themeBox?.width ?? 0, `Theme toggle width at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(themeBox?.height ?? 0, `Theme toggle height at ${width}px`).toBeGreaterThanOrEqual(44);

      await menuBtn.click();
      const drawer = page.getByRole("dialog", { name: /Antlers Navigation Drawer/i });
      await expect(drawer).toBeVisible();

      // Drawer fits viewport height and locks background scroll
      const drawerMetrics = await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]');
        return {
          bodyOverflow: document.body.style.overflow,
          height: dialog ? dialog.getBoundingClientRect().height : 0,
          innerHeight: window.innerHeight,
        };
      });
      expect(drawerMetrics.bodyOverflow).toBe("hidden");
      expect(drawerMetrics.height).toBeLessThanOrEqual(drawerMetrics.innerHeight + 2);

      // Close button is >= 44x44
      const closeBtn = page.getByRole("button", { name: /Close navigation menu/i });
      const closeBox = await closeBtn.boundingBox();
      expect(closeBox?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      // Toggle dark mode from inside drawer
      const drawerThemeBtn = drawer.locator('[data-testid="theme-toggle"]');
      await drawerThemeBtn.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      // Toggle back to light mode
      await drawerThemeBtn.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

      // Close drawer cleanly
      await closeBtn.click();
      await expect(drawer).not.toBeVisible();
    }
  });

  test("Capture visual inspection screenshots at 320px, 390px, 768px, and 1440px in Light & Dark Mode", async ({
    page,
  }) => {
    const capturePoints = [
      { name: "320", width: 320, height: 640 },
      { name: "390", width: 390, height: 844 },
      { name: "768", width: 768, height: 1024 },
      { name: "1440", width: 1440, height: 900 },
    ];

    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      for (const vp of capturePoints) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto("/home", { waitUntil: "networkidle" });
        await page.evaluate((t) => {
          document.documentElement.dataset.theme = t;
          document.documentElement.classList.toggle("dark", t === "dark");
        }, theme);
        await page.waitForTimeout(250);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `home-${theme}-${vp.name}.png`),
          fullPage: false,
        });
      }
    }

    // Also capture open mobile espresso drawer at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/home", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Open sidebar navigation/i }).click();
    await expect(
      page.getByRole("dialog", { name: /Antlers Navigation Drawer/i })
    ).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "drawer-mobile-390.png"),
      fullPage: false,
    });
  });
});
