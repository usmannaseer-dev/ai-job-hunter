# PROGRESS LOG
(agent appends dated entries here after every task)

## 2026-12-19 — Task 1.1: Security & Dependency Audit
- **What changed:** Completed a full read-only security review (auth, cookies, crypto, SSRF, ReDoS, IDOR, Express middleware, AI prompt injection, Next.js headers) and `npm audit` dependency scan. Documented 13 application findings and 15 dependency advisories with remediation mapping in `docs/AUDIT.md`. No application code was changed.
- **Files:** `docs/AUDIT.md` (created), `docs/ROADMAP.md` (ticked 1.1), `docs/PROGRESS.md` (updated).
- **New env vars:** None.
- **Manual test steps:** Review `docs/AUDIT.md` and confirm prioritized remediations before proceeding to Task 1.2.

## 2026-12-19 — Task 1.2: Express Security Hardening
- **What changed:** Hardened the Express 5 API with `trust proxy`, disabled `x-powered-by`, explicit Helmet CSP/CORP/Referrer-Policy, strict CORS allowlist (403 on disallowed origin), Express-5-safe `mongoSanitize` and `hppGuard` middlewares, dedicated `aiRateLimiter` and `scanRateLimiter`, timing-safe `x-scan-secret` verification, Zod query/param validation (`objectIdSchema`), `$regex` escaping on job search, SSRF protection + timeout/size cap on `import-url`, resume `multer` fileFilter, central error handling for Mongoose/Multer/JSON errors, production fail-fast secret checks, and removed unused `nodemailer`. Added 6 integration tests in `server/tests/security-hardening.test.ts`.
- **Files:** `server/src/app.ts`, `server/src/config/env.ts`, `server/src/middlewares/{security,validate,rateLimit,scanSecret,error}.ts`, `server/src/utils/ssrf.ts`, `server/src/services/jobImport.service.ts`, `server/src/controllers/jobs.controller.ts`, `server/src/routes/{jobs,tracker,match,chat,scan,profile}.routes.ts`, `server/package.json`, `package-lock.json`, `server/tests/security-hardening.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None (production now enforces `JWT_SECRET >= 32` chars and `SCAN_SECRET >= 16` chars).
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify `security-hardening.test.ts`, or send a disallowed `Origin` header / invalid ObjectId to `/api/jobs/bad-id` and confirm `403`/`400` responses.

## 2026-12-19 — Task 1.3: CSRF Protection, Password Hashing, Login Lockout & TTL Audit Log
- **What changed:** Added double-submit cookie CSRF protection (`csrf_token` cookie + timing-safe `X-CSRF-Token` header verification + `GET /api/auth/csrf`, wired into `client/src/lib/api.ts` and `useStreamChat.ts` with 403 auto-refresh). Upgraded `bcryptjs` cost to `12` (4 in test) with transparent rehashing on login and 128-char password cap. Added 5-attempt / 15-minute account login lockout (`423 Locked`) on `User`. Created 90-day TTL `AuditLog` model & service logging auth, BYOK, and CSRF events (zero secrets logged). Added 3 integration tests in `server/tests/auth-security.test.ts`.
- **Files:** `server/src/models/{AuditLog,User}.ts`, `server/src/services/{audit,auth}.service.ts`, `server/src/middlewares/csrf.ts`, `server/src/controllers/{auth,profile}.controller.ts`, `server/src/routes/auth.routes.ts`, `server/src/app.ts`, `server/src/scripts/initDb.ts`, `client/src/lib/api.ts`, `client/src/hooks/useStreamChat.ts`, `server/tests/setup/csrf.ts`, `server/tests/auth-security.test.ts`, `server/tests/{auth-profile,ai-tracker-chat,portfolio-upgrades,ai-quota-byok,security-hardening}.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Sign in, confirm `csrf_token` cookie is set and profile updates succeed with `X-CSRF-Token`; try 5 wrong passwords on a test account and confirm the 5th returns `423 Locked` and logs to `auditlogs`.
