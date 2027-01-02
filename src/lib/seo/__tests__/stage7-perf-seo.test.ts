import { afterEach, describe, expect, it } from "vitest";
import nextConfig from "../../../../next.config";
import cloudinaryImageLoader from "@/lib/media/cloudinary-loader";
import { getSiteUrl } from "@/lib/seo/site-url";

describe("Cloudinary direct responsive image loader", () => {
  it("rewrites res.cloudinary.com static URLs to exact requested width without double compression", () => {
    const out = cloudinaryImageLoader({
      src: "https://res.cloudinary.com/dozs9nea8/image/upload/f_auto,q_auto,dpr_auto,w_1200,c_limit/antlers3/static/antlers1",
      width: 640,
      quality: 75,
    });
    expect(out).toBe(
      "https://res.cloudinary.com/dozs9nea8/image/upload/f_auto,q_75,w_640,c_limit/antlers3/static/antlers1"
    );
  });

  it("rewrites versioned user-uploaded Cloudinary URLs cleanly", () => {
    const out = cloudinaryImageLoader({
      src: "https://res.cloudinary.com/dozs9nea8/image/upload/v1740000000/antlers3/items/uid/photo.jpg",
      width: 480,
    });
    expect(out).toBe(
      "https://res.cloudinary.com/dozs9nea8/image/upload/f_auto,q_auto:eco,w_480,c_limit/v1740000000/antlers3/items/uid/photo.jpg"
    );
  });

  it("implements responsive width for local static assets while passing non-Cloudinary external URLs through unchanged", () => {
    expect(
      cloudinaryImageLoader({
        src: "https://lh3.googleusercontent.com/a/avatar",
        width: 64,
      })
    ).toBe("https://lh3.googleusercontent.com/a/avatar");

    expect(
      cloudinaryImageLoader({
        src: "/assets/dashboard/user-hero-scene.jpg",
        width: 640,
      })
    ).toBe("/assets/dashboard/user-hero-scene.jpg?w=640");

    expect(
      cloudinaryImageLoader({
        src: "https://example.com/static/banner.png",
        width: 640,
      })
    ).toBe("https://example.com/static/banner.png");
  });
});

describe("Canonical site URL resolver", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("never emits localhost on Vercel even if NEXT_PUBLIC_APP_URL is localhost", () => {
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "antlers-co.vercel.app";
    expect(getSiteUrl()).toBe("https://antlers-co.vercel.app");
  });

  it("uses NEXT_PUBLIC_APP_URL when configured to a real production domain", () => {
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "https://antlers-co.vercel.app/";
    expect(getSiteUrl()).toBe("https://antlers-co.vercel.app");
  });
});

describe("Head metadata rendering for DevTools Mobile Lighthouse UA", () => {
  it("matches standard Chrome DevTools Moto G Power UA (without Chrome-Lighthouse token)", () => {
    const devToolsMobileUa =
      "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36";
    expect(nextConfig.htmlLimitedBots).toBeInstanceOf(RegExp);
    expect((nextConfig.htmlLimitedBots as RegExp).test(devToolsMobileUa)).toBe(true);
  });
});
