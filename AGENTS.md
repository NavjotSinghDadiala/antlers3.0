# AGENTS.md — Antlers 3.0

This file defines the permanent workspace boundaries, GitHub Sync Policy, and development permissions for all AI agents and contributors working on **Antlers 3.0**.

---

## 1. Workspace Boundary (Strict)

- **ONLY Active Project:** `D:\antler\antlers3.0`
- **Legacy Project (DO NOT TOUCH):** `D:\antler\antlers2.0` — must remain completely untouched (no edits, no deletes, no git operations, no builds).
- **Pre-Flight Verification:** Before starting any development session or running mutating commands, verify that the terminal is bound to the active workspace:
  - `Get-Location` → `D:\antler\antlers3.0`
  - `git rev-parse --show-toplevel` → `D:/antler/antlers3.0`
  - `git remote -v` → must include BOTH:
    - `origin` → `https://github.com/NavjotSinghDadiala/antlers3.0.git` (Personal GitHub)
    - `antlers` → `https://github.com/antlers2027/antlers.git` (Antlers Organization/Account)
- If the terminal points to any other directory, **stop immediately and report the issue**. Never proceed or assume the path is correct.

---

## 2. Permanent Dual-Repository GitHub Sync Policy

- **Personal Remote (`origin`):** `https://github.com/NavjotSinghDadiala/antlers3.0.git`
- **Antlers Remote (`antlers`):** `https://github.com/antlers2027/antlers.git`
- **Primary Branch:** `main` (synchronized across BOTH remotes)

### Mandatory Push Workflow
Whenever the user says **"push to GitHub"**, **"push changes"**, or asks to **commit and push**:
1. Inspect the working tree (`git status`) and review all changes (`git diff`).
2. Run relevant verification checks (`npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` for feature/structural changes).
3. Verify no accidentally staged secrets, `.env` / `.env.local` files, service-account credentials, API keys, or generated build outputs (`.next/`, `node_modules/`) are included.
4. Stage only intended files (`package-lock.json` kept consistent with `package.json` whenever dependencies change).
5. Create one focused, atomic, meaningful commit.
6. Push that exact commit to **`origin main`**.
7. Push that exact commit to **`antlers main`**.
8. Verify BOTH remote branch hashes (`git ls-remote origin refs/heads/main` and `git ls-remote antlers refs/heads/main`) match the local `HEAD` commit.
9. Report both push results and the verified commit hash.

### Strict Sync Rules
- Both repositories (`origin` and `antlers`) must always stay synchronized on `main`.
- **Never** force-push (`git push --force` / `--force-with-lease`) or rewrite shared Git history.
- **Never** delete, rename, overwrite, or replace either remote (`origin` remains personal; `antlers` remains Antlers-owned).
- **Never** silently skip a failed push. If one push succeeds and the other fails, clearly report the partial synchronization and resolve it safely.
- **Never** push to GitHub, create tags/releases, or merge branches unless explicitly requested by the user.
- **Never** deploy automatically after pushing.
- **Never** commit `.env`, API keys, service-account credentials, or other secrets.
- Preserve all existing project files and commit history.

---

## 3. Development Permissions & Guardrails

### Permitted During Approved Tasks (Inside `D:\antler\antlers3.0` Only)
- Inspecting files, git status/diff/log, and project documentation.
- Creating and editing source files, tests, and documentation scoped to the user's request.
- Running local non-destructive commands: `npm run typecheck`, `npm run lint`, `npm run build`, `npm ls`, and targeted test commands.

### Requires Explicit User Approval
- **Git remote & destructive git actions:** `git push`, `git reset --hard`, `git clean`, discarding uncommitted user changes, branch deletion, or history rewrites.
- **Deployments & live infrastructure:** Deploying Next.js builds, deploying `firestore.rules` or `firestore.indexes.json`, or modifying live Firebase/Cloudinary/Brevo/Upstash configurations.
- **Dependency & environment changes:** Installing/removing packages, upgrading major framework versions, or modifying `.env*` secrets.
- **Scope expansion:** Starting new features, refactoring untouched modules, or altering architectural/security contracts not requested by the user.

### Strictly Prohibited
- Reading/writing/modifying/deleting anything in `D:\antler\antlers2.0`.
- Committing credentials, tokens, or `.env.local` files.
- Bypassing authentication, RBAC, or Firestore security rules (e.g., never using Upstash Redis for auth/RBAC; keep Google Sign-In + HTTP-only server-verified session cookies intact).
- Reporting checks as passed without actually running and verifying them.

---

## 4. Project Quick Reference

- **Stack:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Firebase Auth & Firestore, Firebase Admin SDK, Cloudinary, Brevo, Upstash Redis.
- **Key Scripts (`package.json`):**
  - `npm run dev` — Local development server (`next dev --turbopack`)
  - `npm run typecheck` — TypeScript check (`tsc --noEmit`)
  - `npm run lint` — ESLint (`next lint`)
  - `npm run build` — Production build (`next build`)
