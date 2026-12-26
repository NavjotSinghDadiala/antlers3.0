import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/home",
  "/what-we-offer",
  "/how-it-works",
  "/community",
  "/swap-events",
  "/games",
  "/blog",
  "/signin",
];

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

test.describe("Stage 14 Real Browser E2E — Public Routes, Security Headers & SEO", () => {
  test("Landing page (/) has head meta description, canonical, security headers, zero console errors, and loaded hero images", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);

    // Security headers
    const headers = response?.headers() ?? {};
    expect(headers["content-security-policy"]).toBeTruthy();
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");

    // SEO metadata in <head>
    const metaDesc = await page.locator('head meta[name="description"]').getAttribute("content");
    expect(metaDesc && metaDesc.length > 30).toBe(true);
    const canonical = await page.locator('head link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBeTruthy();

    // Hero visible and above-the-fold images decoded
    await expect(page.locator("h1")).toBeVisible();
    const brokenPriorityImages = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs
        .filter((img) => img.loading !== "lazy" && img.complete && img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenPriorityImages).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("All public routes render HTTP 200 with zero uncaught errors", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Expected 200 on ${route}`).toBe(200);
      await expect(page.locator("main")).toBeVisible();
    }
    expect(pageErrors).toEqual([]);
  });

  test("Protected routes redirect unauthenticated visitors to /signin", async ({ page }) => {
    for (const protectedRoute of ["/dashboard", "/admin", "/items/new"]) {
      await page.goto(protectedRoute, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/signin/);
    }
  });

  test("404 recovery page renders cleanly with Explore Marketplace link", async ({ page }) => {
    const res = await page.goto("/non-existent-stage14-route", {
      waitUntil: "domcontentloaded",
    });
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("link", { name: /Explore Marketplace/i })).toBeVisible();
  });

  test("/home discovery search input and category filter work interactively", async ({
    page,
  }) => {
    await page.goto("/home", { waitUntil: "domcontentloaded" });
    const search = page.getByLabel("Search community items");
    await expect(search).toBeVisible();
    await search.fill("camera");
    await expect(search).toHaveValue("camera");

    const booksBtn = page.locator('button[data-category="books"]');
    await booksBtn.click();
    await expect(booksBtn).toHaveAttribute("aria-pressed", "true");
  });

  test("Mobile drawer opens, traps/shows navigation, and closes on Escape at 360px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/home", { waitUntil: "domcontentloaded" });

    const trigger = page.getByRole("button", { name: /Open sidebar navigation/i });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const drawer = page.getByRole("dialog", { name: /Antlers Navigation Drawer/i });
    await expect(drawer).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
  });

  for (const vp of VIEWPORTS) {
    test(`Zero horizontal overflow across key routes at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ["/", "/home", "/swap-events", "/what-we-offer", "/signin"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(
          overflow,
          `Horizontal overflow (${overflow}px) on ${route} at ${vp.name}`
        ).toBeLessThanOrEqual(1);
      }
    });
  }
});
