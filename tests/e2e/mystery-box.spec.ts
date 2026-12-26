import { expect, test } from "@playwright/test";

test.describe("Mystery Box — Complete Frontend, Responsive (9 Viewports), Keyboard & Access QA", () => {
  test("MB-UI-001: Games page spotlights Mystery Box, loads images cleanly, and navigates to /games/mystery-box", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("/api/auth/session")) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/games", { waitUntil: "networkidle" });

    const spotlightLink = page.locator('a[href="/games/mystery-box"]').first();
    await expect(spotlightLink).toBeVisible();
    await spotlightLink.click();

    await expect(page).toHaveURL(/\/games\/mystery-box$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Something wonderful is waiting for you/i
    );

    await page.waitForLoadState("networkidle");

    // Verify zero broken visible <img> elements
    const brokenImages = await page.evaluate(() =>
      Array.from(document.images)
        .filter(
          (img) =>
            img.offsetParent !== null &&
            (!img.complete || img.naturalWidth === 0)
        )
        .map((img) => img.src)
    );
    expect(brokenImages).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test("MB-UI-002: Mystery Box landing has zero horizontal overflow across all 9 required viewports (320px to 1920px)", async ({
    page,
  }) => {
    const viewports = [
      { width: 320, height: 700 },
      { width: 360, height: 780 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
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

  test("MB-UI-003: Mystery Box FAQ accordion supports pointer clicks, rapid toggles, and keyboard Enter activation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/games/mystery-box", { waitUntil: "networkidle" });

    const faqButton = page
      .getByRole("button", {
        name: /When do I find out who contributed my Mystery Box/i,
      })
      .first();
    await faqButton.scrollIntoViewIfNeeded();
    await expect(faqButton).toBeVisible();

    // Pointer click opens answer
    await faqButton.click();
    await expect(
      page.getByText(/strictly private on the server/i)
    ).toBeVisible();

    // Keyboard Enter closes & re-opens cleanly
    await faqButton.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText(/strictly private on the server/i)
    ).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText(/strictly private on the server/i)
    ).toBeVisible();
  });

  test("MB-UI-004: Protected Mystery Box & Admin routes redirect unauthenticated visitors to /signin", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/games/mystery-box/sample-round/my-box",
      "/games/mystery-box/sample-round/contribute",
      "/games/mystery-box/sample-round/reveal",
      "/admin/mystery-box",
    ]) {
      await page.goto(protectedPath, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/signin/);
    }
  });

  test("MB-UI-005: Mystery Box landing renders cleanly with prefers-reduced-motion enabled on mobile", async ({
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
