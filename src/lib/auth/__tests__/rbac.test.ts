import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertSameOrigin } from "@/lib/api/origin";
import { isAllowlistedAdminEmail } from "@/lib/auth/admin-allowlist.server";

const mockGetServerSession = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getServerSession: () => mockGetServerSession(),
}));

import { requireAdmin, requireAuth } from "@/lib/auth/rbac";

describe("Admin allowlist & RBAC enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows ONLY the two verified Antlers administrator emails", () => {
    expect(isAllowlistedAdminEmail("dadialanavjotsingh@gmail.com")).toBe(true);
    expect(isAllowlistedAdminEmail("antlers.sharing@gmail.com")).toBe(true);
    expect(isAllowlistedAdminEmail("  ANTLERS.SHARING@GMAIL.COM  ")).toBe(true);

    expect(isAllowlistedAdminEmail("normal.user@gmail.com")).toBe(false);
    expect(isAllowlistedAdminEmail("admin@antlers.click")).toBe(false);
    expect(isAllowlistedAdminEmail("dadialanavjotsingh@evil.com")).toBe(false);
    expect(isAllowlistedAdminEmail("")).toBe(false);
    expect(isAllowlistedAdminEmail(null)).toBe(false);
    expect(isAllowlistedAdminEmail(undefined)).toBe(false);
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockGetServerSession.mockResolvedValue(null);
    await expect(requireAuth()).rejects.toMatchObject({ statusCode: 401 });
    await expect(requireAdmin()).rejects.toMatchObject({ statusCode: 401 });
  });

  it("rejects ordinary verified users from requireAdmin with 403", async () => {
    mockGetServerSession.mockResolvedValue({
      uid: "user-normal",
      email: "member@gmail.com",
      displayName: "Member",
      photoURL: null,
      emailVerified: true,
      role: "USER",
      isAdmin: false,
    });

    await expect(requireAdmin()).rejects.toMatchObject({
      statusCode: 403,
      code: "ADMIN_FORBIDDEN",
    });
  });

  it("rejects spoofed isAdmin flag when email is not on the server allowlist", async () => {
    mockGetServerSession.mockResolvedValue({
      uid: "user-spoof",
      email: "attacker@gmail.com",
      displayName: "Attacker",
      photoURL: null,
      emailVerified: true,
      role: "ADMIN",
      isAdmin: true,
    });

    await expect(requireAdmin()).rejects.toMatchObject({
      statusCode: 403,
      code: "ADMIN_FORBIDDEN",
    });
  });

  it("grants requireAdmin to allowlisted verified administrator", async () => {
    mockGetServerSession.mockResolvedValue({
      uid: "admin-1",
      email: "antlers.sharing@gmail.com",
      displayName: "Antlers Admin",
      photoURL: null,
      emailVerified: true,
      role: "ADMIN",
      isAdmin: true,
    });

    const session = await requireAdmin();
    expect(session.uid).toBe("admin-1");
    expect(session.isAdmin).toBe(true);
  });
});

describe("CSRF Origin & Referer guard", () => {
  it("allows same-origin requests", () => {
    const req = new Request("http://localhost:3000/api/items", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(() => assertSameOrigin(req)).not.toThrow();
  });

  it("rejects cross-origin Origin headers with 403", () => {
    const req = new Request("http://localhost:3000/api/items", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example.com",
      },
    });
    expect(() => assertSameOrigin(req)).toThrowError(/Cross-origin/);
  });

  it("rejects cross-origin Referer headers when Origin is absent", () => {
    const req = new Request("http://localhost:3000/api/items", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        referer: "https://evil.example.com/phish",
      },
    });
    expect(() => assertSameOrigin(req)).toThrowError(/Cross-origin/);
  });
});
