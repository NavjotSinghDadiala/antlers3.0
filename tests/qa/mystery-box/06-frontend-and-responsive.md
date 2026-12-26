# Mystery Box — Frontend, Responsive & Visual QA (`06-frontend-and-responsive.md`)

**Tooling:** Playwright Test running against real system Google Chrome (`channel: "chrome"`) serving the production Next.js build (`next start -p 3098`).  
**Test File:** `tests/e2e/mystery-box.spec.ts`

## 1. Automated Browser QA Cases

| Test ID | Scope | Viewports / Mode | Checks Verified | Status |
|---|---|---|---|---|
| MB-UI-001 | `/games` Spotlight -> `/games/mystery-box` | `1280x800` | Spotlight visible & clickable, navigation lands on `/games/mystery-box`, H1 renders, zero broken `<img>` elements (`naturalWidth > 0`), zero console errors, zero HTTP `>= 400` network responses | **PASS** |
| MB-UI-002 | Full Responsive Sweep (9 Viewports) | `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px` | `scrollWidth - innerWidth <= 2px` across every single breakpoint — zero horizontal overflow or clipping | **PASS** |
| MB-UI-003 | Interactive FAQ & Keyboard Accessibility | `1280x900` | Pointer click expands collapsed FAQ answer; keyboard focus + `Enter` closes and re-opens answer cleanly | **PASS** |
| MB-UI-004 | Protected Route Guards | Default | Direct navigation to `/my-box`, `/contribute`, `/reveal`, `/admin/mystery-box` redirects unauthenticated visitors to `/signin` | **PASS** |
| MB-UI-005 | Reduced-Motion Accessibility | `390x844` + `prefers-reduced-motion: reduce` | Hero renders cleanly, animations respect `useReducedMotion()`, zero horizontal overflow | **PASS** |

## 2. Authenticated UI Controls Requiring Manual Browser Acceptance
Because real Google OAuth sign-in is not automated in headless CI:
- Interactive lid-lift gift unboxing animation on `/games/mystery-box/[roundId]/reveal` (verified in code + `useReducedMotion()`, pending live Google OAuth walkthrough).
- Multi-photo file-picker upload preview & `Trash2` removal on `/games/mystery-box/[roundId]/contribute` (upload API & security verified via Vitest; live Cloudinary UI preview pending manual walkthrough).
- Mobile touch ergonomics of `/admin/mystery-box` Meetup Desk (`Check In`, `Collect & Tag Item`, `Distribute to Recipient`, `Log Exception`) on physical mobile devices (pending manual walkthrough).
