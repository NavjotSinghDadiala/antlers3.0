# Antlers 3.0 — Web Application Security Audit Plan (`application-security-plan.md`)

**Framework Reference:** OWASP Top 10 (2021) + ASVS L2 verification controls.  
**Target:** `D:\antler\antlers3.0` (source code, build output `.next/static/`, local production server, Vitest security suites, Playwright Chrome E2E, `npm audit --omit=dev`).

## Scope Covered
1. **A01 Broken Access Control:** RBAC allowlist (`dadialanavjotsingh@gmail.com`, `antlers.sharing@gmail.com`), IDOR across items, borrows, swaps, chat, notifications, and Mystery Box records.
2. **A02 Cryptographic Failures & Secrets:** Cookie flags (`httpOnly`, `secure`, `sameSite`), CSPRNG derangement (`crypto.randomInt`), client-bundle secret scan, `.gitignore` hygiene.
3. **A03 Injection:** Zod schema validation, React auto-escaping, NoSQL query parameterization, upload magic-byte & MIME validation, SVG XSS blocking.
4. **A05 Security Misconfiguration:** CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `poweredByHeader: false`, `productionBrowserSourceMaps: false`, `no-store, private` on private APIs.
5. **A06 Vulnerable & Outdated Components:** `npm audit --omit=dev`.
6. **A07 Identification & Authentication Failures:** Google-only sign-in, verified email enforcement, 5-minute recent-auth check, session revocation on logout, rate limiting on `/api/auth/session`.
7. **A08 Software & Data Integrity / DoS Resilience:** CSRF `Origin` + `Referer` enforcement, 256 KB JSON payload ceiling (`413`), transactional concurrency locks.

**Out of Scope / Blocked:** Active scanning against live production (`https://antlers-co.vercel.app/`), live Firebase Emulator rules test runner (Java/Emulator not started; rules verified statically + live default-deny confirmed), and OWASP ZAP active scanning.
