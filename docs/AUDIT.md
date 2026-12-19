# Security & Dependency Audit — AI Job Hunter

**Audit Date:** 2026-12-19  
**Scope:** Full-stack repository review (`client/`, `server/`, dependencies, auth, crypto, AI prompts, and MongoDB queries). No application code was modified in this task.

---

## 1. Threat Model Summary

| Asset | Primary Threats | Current Exposure |
| --- | --- | --- |
| User credentials & sessions (`httpOnly` JWT) | Brute-force login, CSRF on cookie-authenticated mutations, long-lived non-revocable JWTs, weak production fallback secrets | **High** |
| Encrypted BYOK API keys (`User.encryptedGeminiApiKey`) | Key-encryption key tied to `JWT_SECRET` (rotating JWT breaks decryption); no separate `AI_KEY_ENCRYPTION_SECRET` | **High** |
| Server network egress (`POST /api/jobs/import-url`) | SSRF to internal/loopback/cloud-metadata IPs (`169.254.169.254`, `127.0.0.1`, RFC1918), unbounded response body DoS | **Critical** |
| MongoDB Atlas M0 (512 MB) | Unescaped `$regex` ReDoS in `GET /api/jobs`, missing NoSQL operator sanitization, unvalidated ObjectIds returning 500s | **High** |
| AI Prompts (`aiMatch`, `careerAi`, `chat`) | Direct prompt injection from untrusted job descriptions & CV text; no delimiters, no Zod output validation | **High** |
| Dependencies (`npm audit`) | 15 advisories (6 critical, 4 high, 5 moderate), including `mongodb` driver, `zod`, `nodemailer` (unused), `postcss`/`next`, and dev `vitest`/`tinypool` | **Critical** |

---

## 2. Application Security Findings

### Critical

1. **SSRF & Unbounded Fetch in External Job URL Importer**
   - **Where:** `server/src/services/jobImport.service.ts` (`defaultPageFetcher`), `server/src/routes/jobs.routes.ts`
   - **Issue:** `importUrlSchema` accepts any `z.string().url()` (including `http://127.0.0.1`, `http://169.254.169.254/latest/meta-data/`, `file://`, or private RFC1918 hosts) and calls `fetch(url)` with no protocol allowlist (`https:` only), no DNS/IP private-range block, no redirect validation, no timeout, and no response size cap.
   - **Remediation:** Enforce `https:`-only URLs, resolve DNS and block loopback/link-local/RFC1918/IPv6 private ranges before fetching, set an `AbortSignal.timeout(8000)`, disable or re-validate redirects, and cap HTML response size (e.g., 1 MB). *(Address in Tasks 1.2 / 3.1)*

### High

2. **Weak Default Secrets Allowed in Production**
   - **Where:** `server/src/config/env.ts` (`JWT_SECRET`, `SCAN_SECRET`)
   - **Issue:** Even when `NODE_ENV === "production"`, missing or short `JWT_SECRET` / `SCAN_SECRET` silently fall back to hardcoded strings (`"local-dev-jwt-secret-key-min-32-characters"`, `"local-dev-scan-secret-key"`).
   - **Remediation:** Fail fast on startup in `production` if `JWT_SECRET` (< 32 chars), `SCAN_SECRET` (< 16 chars), or `AI_KEY_ENCRYPTION_SECRET` are missing. *(Task 1.2 / 1.4)*

3. **Timing Attack on `x-scan-secret` Comparison**
   - **Where:** `server/src/middlewares/scanSecret.ts`
   - **Issue:** Uses plain string inequality (`headerSecret !== env.SCAN_SECRET`) instead of `crypto.timingSafeEqual`.
   - **Remediation:** Compare fixed-length SHA-256 digests with `crypto.timingSafeEqual`. *(Task 1.2)*

4. **ReDoS & Unescaped Regex in Job Search**
   - **Where:** `server/src/controllers/jobs.controller.ts` (`listJobs`)
   - **Issue:** Raw query params `q` and `tag` are passed directly into MongoDB `$regex` without escaping regex metacharacters or capping length, enabling ReDoS against Atlas M0.
   - **Remediation:** Validate `req.query` with Zod (length cap), escape regex metacharacters, or use MongoDB `$text` search. *(Tasks 1.2 / 3.3)*

5. **Missing Express Hardening Middleware (`mongo-sanitize`, `hpp`, Strict CSP, Trust Proxy)**
   - **Where:** `server/src/app.ts`
   - **Issue:** `app.set("trust proxy", 1)` is not set (behind Vercel/Render reverse proxies, `express-rate-limit` may bucket all users under the proxy IP). No `express-mongo-sanitize` (NoSQL `$` operator stripping), no `hpp` (HTTP parameter pollution), and `helmet()` uses default CSP rather than an explicit policy.
   - **Remediation:** Configure `trust proxy`, explicit Helmet CSP, strict CORS origin allowlist, `mongo-sanitize`, `hpp`, and `Zod` validation on query/params as well as body. *(Task 1.2)*

6. **No CSRF Protection, Login Lockout, or Security Audit Logging**
   - **Where:** `server/src/app.ts`, `server/src/controllers/auth.controller.ts`, `server/src/services/auth.service.ts`
   - **Issue:** Cookie-authenticated mutations (`POST`/`PATCH`/`DELETE`) rely solely on `SameSite=Lax` without CSRF token or `Origin`/`Referer` verification; no per-account lockout after repeated failed logins; no TTL audit-log collection for auth/key/admin events.
   - **Remediation:** Add CSRF double-submit or custom-header/Origin check, progressive account lockout on failed logins, and a TTL `AuditLog` collection. *(Task 1.3)*

7. **Non-Revocable 7-Day JWT Without Refresh Token Rotation**
   - **Where:** `server/src/services/auth.service.ts`, `server/src/controllers/auth.controller.ts`
   - **Issue:** Issues a single 7-day stateless JWT with no revocation list, no refresh token rotation, and no `logout-all-devices` capability; `bcrypt` cost is `10` (recommend `12`).
   - **Remediation:** Implement short-lived access token + 30-day rotating hashed refresh token stored in MongoDB with reuse detection, `logout`, and `logout-all-devices`. *(Task 1.4)*

8. **Prompt Injection Exposure in AI Services**
   - **Where:** `server/src/services/aiMatch.service.ts`, `server/src/services/careerAi.service.ts`, `server/src/services/chat.service.ts`
   - **Issue:** Untrusted `job.description` and `user.resumeText` are interpolated directly into prompts without XML/markdown delimiters, control-phrase stripping, or system/user role separation (`chat.service.ts` sends `systemContext` as `role: "user"`). `aiMatch.service.ts` uses `JSON.parse` without Zod validation.
   - **Remediation:** Route all AI calls through the Stage 2 provider router with versioned prompt templates, delimited untrusted blocks, control-phrase stripping, and Zod-validated JSON output. *(Tasks 2.2–2.6)*

9. **BYOK Encryption Key Coupled to `JWT_SECRET`**
   - **Where:** `server/src/services/aiQuota.service.ts` (`deriveKey`)
   - **Issue:** AES-256-GCM key is derived from `SHA-256(env.JWT_SECRET)`. Rotating `JWT_SECRET` invalidates every stored user API key.
   - **Remediation:** Use dedicated `AI_KEY_ENCRYPTION_SECRET` env var (with migration/fallback support). *(Tasks 2.4 / 2.5)*

### Medium

10. **No Next.js `middleware.ts` Route Protection or Frontend Security Headers**
    - **Where:** `client/next.config.ts`, `client/src/`
    - **Issue:** Dashboard routes rely only on client-side `useAuth` redirects; no `middleware.ts` gate or `headers()` (`X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP) in `next.config.ts`.
    - **Remediation:** Add `client/src/middleware.ts` and Next.js security headers. *(Task 1.7)*

11. **Missing Admin Seeding, RBAC Enforcement, and Account Deletion**
    - **Where:** `server/src/models/User.ts`, `server/src/routes/scan.routes.ts`
    - **Issue:** Any authenticated user can trigger `POST /api/scan/manual` (which fetches 4 external feeds and writes to MongoDB) with no admin role check or strict per-route rate limit. No `ADMIN_EMAIL`/`ADMIN_PASSWORD` env seeder, no `/admin` dashboard, and no password-confirmed account deletion with cascade cleanup (`Application`, `MatchScore`, `ChatMessage`, future RAG `documents`/`chunks`).
    - **Remediation:** Enforce RBAC (`requireAdmin`), seed admin from env, rate-limit manual scans, and add cascade account deletion. *(Tasks 1.5, 1.6)*

12. **Unvalidated MongoDB ObjectId Params & Error Handling**
    - **Where:** `server/src/controllers/jobs.controller.ts`, `tracker.controller.ts`, `match.controller.ts`, `server/src/middlewares/error.ts`
    - **Issue:** Invalid `:id` / `:jobId` strings throw Mongoose `CastError` which bubbles to a generic `500 Internal server error` instead of `400 Bad Request`.
    - **Remediation:** Validate ObjectIds in Zod param schemas and handle `CastError` cleanly in `errorHandler`. *(Task 1.2)*

13. **Resume Upload MIME/Magic-Byte Validation**
    - **Where:** `server/src/routes/profile.routes.ts`, `server/src/controllers/profile.controller.ts`
    - **Issue:** `multer` checks only `fileSize: 5 MB` with no `fileFilter` or magic-byte check (`%PDF-`) before passing the buffer to `pdf-parse`; `file.originalname` is stored unsanitized.
    - **Remediation:** Add `fileFilter`, verify PDF/DOCX magic bytes, sanitize filename, and add `DELETE /api/profile/resume`. *(Tasks 1.2 / 3.4)*

### Low / Verified Good Controls
- **IDOR Check (Current Routes):** `Application`, `MatchScore`, and `ChatMessage` queries all scope by `userId: req.user._id`. No cross-user data leak was found in existing controllers; re-verify as new routes/RAG collections are added.
- **Secret Hygiene:** `.gitignore` properly excludes `.env` and `.env.*` while keeping `.env.example`; `User.view.ts` never returns `passwordHash` or `encryptedGeminiApiKey`.
- **Host AI Kill Switch:** `HOST_AI_MODE=disabled` is active by default, preventing unintended host API spend.

---

## 3. Dependency Audit (`npm audit`)

**Summary:** `15 vulnerabilities` (`6 critical`, `4 high`, `5 moderate`, `0 low`) across 724 total dependencies.

| Package | Severity | Runtime / Dev | Key Advisory & Impact | Recommended Action |
| --- | --- | --- | --- | --- |
| `mongodb` (via `mongoose` & `mongodb-memory-server`) | **Critical** | Runtime & Dev | SRV validation redirect (`GHSA-qmhq-mh7j-xr7c`), timeout cross-user reply exposure (`GHSA-77w5-j825-v4qm`), OIDC token leak (`GHSA-c5cf-gf4q-92vj`) | Upgrade `mongoose` (and `mongodb-memory-server`) in a dedicated dependency-upgrade pass; verify tests. |
| `tinypool` / `vitest` / `@vitest/mocker` | **Critical** | Dev only | Prototype pollution to RCE in worker options (`GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr`); path traversal in mocker | Upgrade `vitest` (breaking major; dev/CI only). |
| `zod` (direct & via `@google/genai`) | **High** | Runtime | Memory exhaustion on oversized constrained collections (`GHSA-mrhx-c7xc-m3w5`) | Upgrade `zod` (and `@google/genai`) alongside Task 1.2 / Stage 2; enforce strict body/array size limits now. |
| `nodemailer` | **High** | Unused Runtime | 20+ advisories (SMTP command/header injection, DoS, SSRF). **Note:** Project uses Telegram/Brevo HTTPS APIs, not SMTP. | **Remove unused `nodemailer` dependency** from `server/package.json` in Task 1.2 to eliminate all 20+ advisories at zero cost. |
| `postcss` (via `next`) | **High** | Build / Runtime | XSS in CSS stringify & sourceMappingURL path traversal (`GHSA-qx2v-qp2m-jg93`, `GHSA-r28c-9q8g-f849`) | Track Next.js patch/upgrade (currently `15.5.29`; fix requires Next 16 or upstream backport). |
| `uuid` (via `node-cron` & `gaxios`) | **Moderate** | Runtime | Missing buffer bounds check in v3/v5/v6 (`GHSA-w5hq-g745-h8pq`) | Upgrade `node-cron` / `gaxios` when updating server deps. |

---

## 4. Recommended Remediation Order

1. **Task 1.2 (Next):** Express hardening (`trust proxy`, Helmet CSP, strict CORS, `mongo-sanitize`, `hpp`, timing-safe `scanSecret`, Zod param/query validation + regex escaping, ObjectId/CastError handling, SSRF guard on `import-url`, remove unused `nodemailer`, fail-fast prod secrets).
2. **Task 1.3:** CSRF protection, bcrypt cost 12, login lockout, TTL `AuditLog`.
3. **Task 1.4:** 30-day rotating hashed refresh tokens, `logout`, `logout-all-devices`.
4. **Task 1.5–1.6:** Env-seeded admin, RBAC on `/api/scan/manual` & `/admin`, cascade account deletion.
5. **Task 1.7:** Next.js `middleware.ts` route protection & security headers.
6. **Stage 2 & 3R:** Separate `AI_KEY_ENCRYPTION_SECRET`, provider router, delimited/Zod-validated prompts, and RAG `ownerId` isolation + evals.
