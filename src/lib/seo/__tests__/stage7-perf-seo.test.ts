import { afterEach, describe, expect, it } from "vitest";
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
      "https://res.cloudinary.com/dozs9nea8/image/upload/f_auto,q_auto:good,w_480,c_limit/v1740000000/antlers3/items/uid/photo.jpg"
    );
  });

  it("passes non-Cloudinary URLs through unchanged", () => {
    expect(
      cloudinaryImageLoader({
        src: "https://lh3.googleusercontent.com/a/avatar",
        width: 64,
      })
    ).toBe("https://lh3.googleusercontent.com/a/avatar");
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
