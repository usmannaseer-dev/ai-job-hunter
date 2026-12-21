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

## 2026-12-19 — Task 1.4: 30-Day Persistent Login & Rotating Refresh Tokens
- **What changed:** Switched access JWT (`token` cookie) to 15-minute TTL with `tv` (`User.tokenVersion`) claim for instant revocation. Added 30-day `httpOnly` `refresh_token` cookie (scoped to `/api/auth`) backed by SHA-256-hashed `RefreshToken` documents with MongoDB TTL auto-expiry and token-family reuse detection (`auth.refresh.reuse_detected`). Added `POST /api/auth/refresh`, updated `POST /api/auth/logout` to revoke current refresh token, and added `POST /api/auth/logout-all` to bump `tokenVersion` and revoke all device sessions. Wired deduplicated silent refresh on `401` in `client/src/lib/api.ts`, added `logoutAll` in `useAuth.ts`, and added "Sign out all devices" button in `DashboardShell.tsx`. Added 3 integration tests in `server/tests/refresh-sessions.test.ts`.
- **Files:** `server/src/models/{RefreshToken,User,AuditLog}.ts`, `server/src/services/auth.service.ts`, `server/src/middlewares/{auth,csrf}.ts`, `server/src/controllers/auth.controller.ts`, `server/src/routes/auth.routes.ts`, `server/src/scripts/initDb.ts`, `client/src/lib/api.ts`, `client/src/hooks/useAuth.ts`, `client/src/components/layout/DashboardShell.tsx`, `server/tests/refresh-sessions.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Sign in on two browsers, confirm `refresh_token` cookie is set with 30-day expiry, click **Sign out all devices** in one browser, and confirm the other browser is immediately logged out on its next request.

## 2026-12-19 — Task 1.5: RBAC, Cross-User IDOR Verification, Env Admin Seeding & `/admin` Page
- **What changed:** Added `requireRole` / `requireAdmin` RBAC middleware with audit logging (`security.rbac.denied`). Added idempotent `seedAdminFromEnv()` reading `ADMIN_EMAIL` / `ADMIN_PASSWORD` on server boot (placeholders added to `server/.env.example`, never hardcoded). Built admin API (`/api/admin/overview`, `/api/admin/users`, `PATCH /api/admin/users/:id/role` with self-demotion guard & `admin.role.updated` audit log) and light-theme `/admin` console page with admin-only link in `DashboardShell`. Verified cross-user IDOR isolation across applications, match scores, chat messages, and profile/role escalation in `server/tests/rbac-idor.test.ts` + `client/src/app/admin/page.test.tsx`.
- **Files:** `server/src/config/env.ts`, `server/.env.example`, `server/src/models/AuditLog.ts`, `server/src/middlewares/auth.ts`, `server/src/services/adminSeed.service.ts`, `server/src/controllers/admin.controller.ts`, `server/src/routes/{admin,index}.routes.ts`, `server/src/server.ts`, `client/src/app/admin/{page,page.test}.tsx`, `client/src/components/layout/DashboardShell.tsx`, `server/tests/rbac-idor.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** `ADMIN_EMAIL`, `ADMIN_PASSWORD` (optional, placeholder names added to `server/.env.example`).
- **Manual test steps:** Set `ADMIN_EMAIL`/`ADMIN_PASSWORD` in your local `server/.env` (or promote an account in Atlas), sign in as admin, visit `/admin` to verify KPIs, user role toggles, and audit logs; sign in as a regular user and confirm `/admin` shows Access Denied and `/api/admin/overview` returns `403`.

## 2026-12-19 — Task 1.6: Password-Confirmed Account Deletion & Cascade Cleanup
- **What changed:** Added `DELETE /api/auth/account` protected by `authenticate`, `authRateLimiter`, `csrfProtect`, and Zod validation (`{ password, confirmation: "DELETE" }`). Verifies current password via `bcryptjs.compare`, protects the shared `demo@aijobhunter.dev` account (`403`), cascades deletion across `Application`, `MatchScore`, `ChatMessage`, `RefreshToken`, and `User`, logs `auth.account.deleted` / `auth.account.delete_failed` in `AuditLog`, and clears session cookies. Added a Danger Zone card in `client/src/app/dashboard/settings/page.tsx` and integration tests in `server/tests/account-delete.test.ts`.
- **Files:** `server/src/models/AuditLog.ts`, `server/src/services/auth.service.ts`, `server/src/controllers/auth.controller.ts`, `server/src/routes/auth.routes.ts`, `client/src/app/dashboard/settings/page.tsx`, `server/tests/account-delete.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Register a temporary test account, save a job in `/dashboard/tracker`, open `/dashboard/settings`, type `DELETE` + your password in the Danger Zone card, confirm deletion redirects to `/` and removes all records for that account.

## 2026-12-19 — Task 1.7: Next.js Middleware Route Protection & Security Headers
- **What changed:** Added `client/src/middleware.ts` gating `/dashboard/*` and `/admin/*` (redirecting unauthenticated visitors to `/login?next=...`), applying `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Robots-Tag: noindex, nofollow` on private routes. Disabled `poweredByHeader` and added fallback `headers()` in `client/next.config.ts`. Added 3 unit tests in `client/src/middleware.test.ts`. **Stage 1: Security and Accounts is now 100% complete.**
- **Files:** `client/src/middleware.ts`, `client/src/middleware.test.ts`, `client/next.config.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard` in an incognito window and verify redirect to `/login?next=%2Fdashboard`; inspect response headers in DevTools Network tab to verify `Content-Security-Policy`, `X-Frame-Options: DENY`, and `X-Robots-Tag: noindex, nofollow`.

## 2026-12-19 — Task 2.1: Competitor Research & Product Strategy
- **What changed:** Benchmarked AI Job Hunter against Teal, Simplify, Huntr, Jobscan, Careerflow, and Welcome to the Jungle (Otta) in `docs/RESEARCH.md`, including a full feature matrix, zero-cost/grounded-RAG differentiators, and a P0–P2 prioritized roadmap aligned to Stages 2–8.
- **Files:** `docs/RESEARCH.md` (created), `docs/ROADMAP.md` (ticked 2.1), `docs/PROGRESS.md` (updated).
- **New env vars:** None.
- **Manual test steps:** Review `docs/RESEARCH.md` to confirm feature priorities before Stage 2 implementation.

## 2026-12-19 — Task 2.2: AI Provider Interface & Free Adapters
- **What changed:** Created the unified `AiProviderAdapter` interface (`generateText`, `generateJSON` with one Zod repair retry, `stream`, `embed`, `capabilities`) and implemented all 6 free-tier adapters: `GeminiAdapter`, `GroqAdapter`, `OpenRouterFreeAdapter` (enforcing `:free` models only), `CloudflareWorkersAiAdapter`, `HuggingFaceAdapter`, and always-available zero-key `RuleBasedLocalAdapter` (match scoring, ATS bullets, interview prep, streaming, and 128-dim hashed embeddings). Added placeholder env vars to `server/.env.example` and 4 unit tests in `server/tests/ai-adapters.test.ts`.
- **Files:** `server/src/services/ai/{types,openaiCompatible}.ts`, `server/src/services/ai/adapters/{gemini,groq,openrouter,cloudflare,huggingface,ruleBased,index}.adapter.ts` / `index.ts`, `server/src/config/env.ts`, `server/.env.example`, `server/tests/ai-adapters.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `HF_API_TOKEN`, `AI_KEY_ENCRYPTION_SECRET` (all optional placeholders in `server/.env.example`).
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify all free adapters and zero-key `RuleBasedLocalAdapter`. Verify each external provider's current free-tier limits on its official docs before enabling keys.

## 2026-12-19 — Task 2.3: AI Router, Backoff, Circuit Breaker, TTL Cache & Kill Switch
- **What changed:** Built `AiRouter` (`server/src/services/ai/router.ts`) implementing the full fallback chain (BYOK override → stored user BYOK → configured free providers respecting `HOST_AI_MODE` and daily quota → zero-key `local-rule`), exponential backoff on retryable 429/5xx errors, per-provider circuit breaker (opens after 3 failures, 60s cooldown), MongoDB TTL `AiResponseCache` (`server/src/models/AiResponseCache.ts`), and runtime global kill switch. Added 3 integration tests in `server/tests/ai-router.test.ts`.
- **Files:** `server/src/models/AiResponseCache.ts`, `server/src/services/ai/{circuitBreaker,router}.ts`, `server/src/scripts/initDb.ts`, `server/tests/ai-router.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify failover, circuit breaker opening, TTL cache hits, and kill-switch routing to `local-rule`.

## 2026-12-19 — Task 2.4: Admin "AI Providers" Management Page & Encrypted Key Store
- **What changed:** Added dedicated AES-256-GCM key encryption/masking (`server/src/utils/keyCrypto.ts`, using `AI_KEY_ENCRYPTION_SECRET` with legacy fallback) and `AiProviderConfig` model. Built admin API endpoints (`GET /api/admin/ai-providers`, `PUT /api/admin/ai-providers/:providerId`, `POST /api/admin/ai-providers/:providerId/test`, `POST /api/admin/ai-providers/kill-switch`) with full audit logging and masked key display only. Built `AiProvidersPanel` inside `/admin` with Global Kill Switch, priority controls, add/rotate/delete key UI, test connection button, and official free-key links. Added integration test in `server/tests/admin-ai-providers.test.ts`.
- **Files:** `server/src/utils/keyCrypto.ts`, `server/src/models/{AiProviderConfig,AuditLog}.ts`, `server/src/controllers/adminAi.controller.ts`, `server/src/routes/admin.routes.ts`, `server/src/scripts/initDb.ts`, `client/src/components/admin/AiProvidersPanel.tsx`, `client/src/app/admin/{page,page.test}.tsx`, `server/tests/admin-ai-providers.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** Uses `AI_KEY_ENCRYPTION_SECRET` (added in Task 2.2).
- **Manual test steps:** Sign in as admin, visit `/admin`, verify the AI Providers panel lists all free providers with "Get a free key" links, test the `local-rule` connection, and toggle the Global Kill Switch.

## 2026-12-19 — Task 2.5: User Personal AI Keys, Delete Keys & External CV Consent
- **What changed:** Added `personalAiKeys` (AES-256-GCM encrypted with masked display), `aiExternalConsent` (default `false`), and `localOnlyAiMode` (default `false`) to `User` and `UserView`. Added `PUT /api/profile/ai-keys/:providerId` and `DELETE /api/profile/ai-keys/:providerId` with Zod validation and audit logging. Updated `AiRouter` to honor `localOnlyAiMode` (strictly routing to `local-rule`) and user multi-provider BYOK keys. Added Privacy Consent & Personal Provider Keys card to `/dashboard/settings` and integration tests in `server/tests/user-ai-settings.test.ts`.
- **Files:** `server/src/models/User.ts`, `server/src/views/user.view.ts`, `server/src/routes/profile.routes.ts`, `server/src/controllers/profile.controller.ts`, `server/src/services/ai/router.ts`, `client/src/types/index.ts`, `client/src/app/dashboard/settings/page.tsx`, `server/tests/user-ai-settings.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard/settings`, toggle External AI Consent and Local-Only Privacy Mode, save a personal provider key, verify only the masked key is shown, and delete it with one click.

## 2026-12-19 — Task 2.6: Versioned Prompt Library & Prompt Injection Defenses
- **What changed:** Created `server/src/services/ai/promptSanitizer.ts` (`sanitizeUntrustedText`, `delimitUntrusted`, `UNTRUSTED_DATA_SYSTEM_RULE`) to strip control phrases and escape delimiter tags on untrusted CV/JD/retrieved text, and `server/src/services/ai/prompts.ts` with versioned prompt builders (`match-v1`, `bullets-v1`, `interview-v1`, `jd-v1`, `coach-v1`) and Zod output schemas. Added 3 tests in `server/tests/prompt-library.test.ts`.
- **Files:** `server/src/services/ai/{promptSanitizer,prompts}.ts`, `server/tests/prompt-library.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify hostile prompt-injection payloads are neutralized and Zod schemas reject malformed outputs.

## 2026-12-19 — Task 2.7: Task-Based Model Routing, Token Budgeting & SSE Helper
- **What changed:** Added `server/src/services/ai/tokenBudget.ts` (`selectModelTier` routing `classify`/`extract`/`score` to fast models and `write`/`coach` to strong models; `fitToTokenBudget` trimming oldest history first and truncating oversized prompts) and wired it into `AiRouter`. Added reusable `server/src/services/ai/sseHelper.ts` for Express SSE streaming with client-disconnect handling. Added 3 tests in `server/tests/ai-budget-sse.test.ts`.
- **Files:** `server/src/services/ai/{tokenBudget,sseHelper,router}.ts`, `server/tests/ai-budget-sse.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify model tier selection, token trimming, and SSE chunk/done event framing.

## 2026-12-19 — Task 2.8: Code-Only Paid AI Adapters (OpenAI & Anthropic)
- **What changed:** Implemented `OpenAiPaidAdapter` (chat, streaming, embeddings) and `AnthropicPaidAdapter` (Messages API) using native `fetch` with zero extra SDKs. Both have `costTier: "paid"` and remain strictly disabled (`isConfigured() === false`, throws `503`) unless a user or admin explicitly supplies their own key. Registered them in `allAdapters` and `adminAi.controller.ts` while keeping `AiRouter` strictly free-first. Added 2 tests in `server/tests/ai-paid-adapters.test.ts`.
- **Files:** `server/src/services/ai/adapters/{openai,anthropic}.adapter.ts`, `server/src/services/ai/adapters/index.ts`, `server/src/services/ai/router.ts`, `server/src/controllers/adminAi.controller.ts`, `server/tests/ai-paid-adapters.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None (zero paid keys in repo or `.env.example`).
- **Manual test steps:** Run `npm.cmd test --workspace=server` to confirm paid adapters stay disabled by default and `AiRouter` falls back to `local-rule` with zero keys.

## 2026-12-19 — Task 2.9: AI Call Observability (30-Day TTL) & Admin Usage/Error Charts
- **What changed:** Created privacy-safe 30-day TTL `AiCallLog` model (`server/src/models/AiCallLog.ts`) and `observability.ts` error classifier (`rate_limit`, `auth`, `timeout`, `upstream_5xx`, `validation`, `unknown`) — strictly zero prompt content, CV text, or API keys logged. Wired observability into `AiRouter`, added `GET /api/admin/ai-metrics` aggregation endpoint, added usage/cache/error/latency bars to `AiProvidersPanel`, and added `server/tests/ai-observability.test.ts`. **Stage 2: AI Layer (free first) is now 100% complete.**
- **Files:** `server/src/models/AiCallLog.ts`, `server/src/services/ai/{observability,router}.ts`, `server/src/controllers/adminAi.controller.ts`, `server/src/routes/admin.routes.ts`, `server/src/scripts/initDb.ts`, `client/src/components/admin/AiProvidersPanel.tsx`, `client/src/app/admin/page.test.tsx`, `server/tests/ai-observability.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Sign in as admin, visit `/admin`, and inspect the **AI Call Observability** section for per-provider call volume, cache hits, average latency, and error-class badges.

## 2026-12-19 — Task 3.1: Job Source Provider Adapter Pattern & Health Registry
- **What changed:** Extended `JobSourceAdapter` with attribution metadata (`displayName`, `attributionUrl`, `requiresAttribution`) and added 10s request timeouts across Remotive, RemoteOK, We Work Remotely, and Arbeitnow. Added `server/src/services/sources/registry.ts` tracking per-source `lastRunAt`, `lastStatus`, `lastCount`, `latencyMs`, and `lastError`, exposed via `GET /api/scan/sources` while preserving SHA-256 deduplication and 30-day partial TTL cleanup.
- **Files:** `server/src/services/sources/{types,registry,remotive,remoteok,weworkremotely,arbeitnow}.ts`, `server/src/services/scan.service.ts`, `server/src/controllers/scan.controller.ts`, `server/src/routes/scan.routes.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Call `GET /api/scan/sources` and verify attribution URLs and live health status per source.

## 2026-12-19 — Task 3.2: Add Free Job Sources (Jobicy, Himalayas, The Muse)
- **What changed:** Added 3 new free public job source adapters (`jobicy.ts`, `himalayas.ts`, `themuse.ts`) with explicit attribution URLs, 10s timeouts, and health-registry tracking. Extended `Job.source` enum and `jobs.routes.ts` validation to include `jobicy`, `himalayas`, and `themuse` (7 total live sources). Added 2 integration tests in `server/tests/job-sources.test.ts`.
- **Files:** `server/src/services/sources/{jobicy,himalayas,themuse}.ts`, `server/src/models/Job.ts`, `server/src/routes/jobs.routes.ts`, `server/src/services/scan.service.ts`, `client/src/types/index.ts`, `server/tests/job-sources.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Verify each external source's current terms/rate limits on its official docs (`jobicy.com`, `himalayas.app`, `themuse.com/developers/api/v2`), then call `GET /api/scan/sources` to view all 7 sources and their health.

## 2026-12-19 — Task 3.3: Job Filters, Search, Pagination & "Posted Within"
- **What changed:** Added `postedWithin` (`24h`, `7d`, `14d`, `30d`) filtering and `totalPages` metadata to `GET /api/jobs`, wired all 7 sources + "Posted Within" selector + Previous/Next pagination controls into `useJobs` and `/dashboard/jobs` (auto-resetting to page 1 on filter changes). Added integration tests in `server/tests/job-filters.test.ts`.
- **Files:** `server/src/routes/jobs.routes.ts`, `server/src/controllers/jobs.controller.ts`, `client/src/hooks/useJobs.ts`, `client/src/app/dashboard/jobs/page.tsx`, `server/tests/job-filters.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard/jobs`, test keyword search, Source selector (all 7 boards), Remote Region, Posted Within (`24h`/`7d`/`14d`/`30d`), and Next/Previous pagination.

## 2026-12-19 — Task 3.4: Optional CV Upload (PDF/DOCX), Editable Profile & Delete-My-CV
- **What changed:** Added zero-dependency native `.docx` ZIP/XML extractor (`extractDocxXmlText` via Node built-in `zlib`) and filename sanitization in `resume.service.ts`. Extended `multer` filter and `/dashboard/settings` upload input to accept `.pdf`, `.docx`, and `.txt`. Added `DELETE /api/profile/resume` (clearing `resumeText`/`resumeFileName` and recording `profile.cv.deleted` audit log) plus a **Delete my CV** button in Settings. Added integration tests in `server/tests/cv-upload-delete.test.ts`.
- **Files:** `server/src/services/resume.service.ts`, `server/src/models/AuditLog.ts`, `server/src/routes/profile.routes.ts`, `server/src/controllers/profile.controller.ts`, `client/src/app/dashboard/settings/page.tsx`, `server/tests/{cv-upload-delete,security-hardening}.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard/settings`, upload a `.pdf` or `.docx` resume, verify extracted skills populate your editable profile, then click **Delete my CV** and confirm CV text and filename are cleared.

## 2026-12-19 — Task 3.5: Profile Match Scoring & Zero-Key Job Recommendations
- **What changed:** Built `server/src/services/recommendations.service.ts` (`computeProfileMatch`, `getRecommendedJobsForUser`) providing deterministic, zero-key weighted match scoring (skills overlap, target role/headline alignment, remote fit, and salary target) blended with cached AI `MatchScore`s when available, excluding rejected tracker jobs. Exposed `GET /api/jobs/recommendations` and added integration test `server/tests/job-recommendations.test.ts`. **Stage 3: Jobs and CV is now 100% complete.**
- **Files:** `server/src/services/recommendations.service.ts`, `server/src/controllers/jobs.controller.ts`, `server/src/routes/jobs.routes.ts`, `server/tests/job-recommendations.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Sign in, set your skills and minimum salary in `/dashboard/settings`, and call `GET /api/jobs/recommendations` to verify ranked jobs with matched/missing skills and explanation reasons (works with zero AI keys).

## 2026-12-19 — Task R.1: Embedding Provider Chain & Admin Embedding Providers Section
- **What changed:** Built `server/src/services/rag/embeddings.ts` implementing the local-first embedding chain: `LocalTransformersEmbeddingAdapter` (optional dynamic Transformers.js MiniLM loader with zero-key 256-dim deterministic word+trigram float32 fallback), free `GeminiEmbeddingAdapter`, and code-only paid adapters (`OpenAiEmbeddingAdapter`, `CohereEmbeddingAdapter`, `VoyageEmbeddingAdapter`) disabled until a key is explicitly supplied. Exposed `embeddingProviders` in `GET /api/admin/ai-providers` and added the **Embedding Providers (RAG Vector Chain)** section to `AiProvidersPanel`. Added tests in `server/tests/rag-embeddings.test.ts`.
- **Files:** `server/src/services/rag/embeddings.ts`, `server/src/controllers/adminAi.controller.ts`, `client/src/components/admin/AiProvidersPanel.tsx`, `server/tests/rag-embeddings.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Sign in as admin, visit `/admin`, and inspect the **Embedding Providers (RAG Vector Chain)** card confirming local embeddings are ready with zero keys and paid adapters require a user/admin key.

## 2026-12-19 — Task R.2: RAG Chunking Pipeline, Documents/Chunks Schema & Storage Budget
- **What changed:** Created `RagDocument` and `RagChunk` Mongoose schemas with `ownerId`, `sourceType`, `embeddingModel`, `embeddingDim`, TTL `expiresAt`, and MongoDB text index. Built heading-aware CV/document chunker (`server/src/services/rag/chunker.ts`, ~380-token chunks, 50-token overlap, per-doc caps) and Atlas M0 storage budget reporter (`server/src/services/rag/storageBudget.ts`). Added 2 tests in `server/tests/rag-chunking-storage.test.ts`.
- **Files:** `server/src/models/{RagDocument,RagChunk}.ts`, `server/src/services/rag/{chunker,storageBudget}.ts`, `server/src/scripts/initDb.ts`, `server/tests/rag-chunking-storage.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify CV heading chunking, model/dim storage, and Atlas M0 storage budget calculations.

## 2026-12-19 — Task R.3: Auto-Indexing CVs & Jobs, Model Re-Indexing & Vector Deletion
- **What changed:** Built `server/src/services/rag/indexer.ts` (`indexUserCv`, `deleteUserCvVectors`, `deleteAllUserRagVectors`, `indexJobDocument`, `indexKnowledgeBaseGuide`, `reindexStaleDocuments`). Wired automatic CV indexing into `uploadResume`, vector deletion into `DELETE /api/profile/resume` and cascade `deleteUserAccount`, and automatic 30-day TTL job indexing into `runJobScan`. Added integration tests in `server/tests/rag-indexing.test.ts`.
- **Files:** `server/src/services/rag/indexer.ts`, `server/src/controllers/profile.controller.ts`, `server/src/services/{scan,auth}.service.ts`, `server/tests/rag-indexing.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Upload a resume in `/dashboard/settings`, verify `ragdocuments`/`ragchunks` are created for your user ID, then click **Delete my CV** and confirm all your CV vectors are removed.

## 2026-12-19 — Task R.4: Hybrid Retrieval (RRF + MMR) & Per-User Isolation Tests
- **What changed:** Built `server/src/services/rag/retrieval.ts` (`hybridRetrieve`, `cosineSimilarity`) combining BM25-like keyword scoring and L2-normalized vector cosine similarity via Reciprocal Rank Fusion (`k = 60`) and Maximal Marginal Relevance (`lambda = 0.72`) diversity selection. Strictly enforces `ownerId` filtering on every private (`cv`/`note`) query and rejects missing `ownerId` with `400`. Verified cross-user isolation and ranking in `server/tests/rag-retrieval.test.ts`.
- **Files:** `server/src/services/rag/retrieval.ts`, `server/tests/rag-retrieval.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to confirm User A can never retrieve User B's CV chunks even when searching User B's exact keywords.

## 2026-12-19 — Task R.5: Grounded Generation Helper with Delimited Context & Citations
- **What changed:** Built `server/src/services/rag/grounded.ts` (`buildGroundedContext`, `generateGroundedAnswer`) wrapping retrieved chunks in sanitized `<untrusted_chunk id="...">` delimiters, returning `[chunkId]` inline citations + structured `citations` array, and responding with `"not found in your CV"` whenever supporting evidence is absent. Added tests in `server/tests/rag-grounded.test.ts`.
- **Files:** `server/src/services/rag/grounded.ts`, `server/tests/rag-grounded.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to verify grounded `[chunkId]` citations, `"not found in your CV"` behavior, and prompt-injection stripping inside retrieved chunks.

## 2026-12-19 — Task R.6: Semantic Job Search & "Jobs Like This" Recommendations
- **What changed:** Built `server/src/services/rag/semanticJobs.ts` (`semanticSearchJobs`, `findSimilarJobs`) powered by hybrid RAG retrieval over indexed `job` chunks, deduplicated by job ID. Exposed `GET /api/jobs/semantic-search` and `GET /api/jobs/:id/similar` with Zod validation, plus integration tests in `server/tests/rag-semantic-jobs.test.ts`.
- **Files:** `server/src/services/rag/semanticJobs.ts`, `server/src/controllers/jobs.controller.ts`, `server/src/routes/jobs.routes.ts`, `server/tests/rag-semantic-jobs.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Call `GET /api/jobs/semantic-search?q=Next.js+TypeScript` and `GET /api/jobs/<jobId>/similar` to verify semantic ranking and exclusion of the source job.

## 2026-12-19 — Task R.7: Curated Knowledge Base (/content/kb) Indexed for Coach
- **What changed:** Authored 4 original Senior SWE career & interview markdown guides in `/content/kb/` (`ats-resume-guide.md`, `system-design-interview.md`, `remote-salary-negotiation.md`, `behavioral-star-framework.md`) and built `server/src/services/rag/kbLoader.ts` to index them into public `kb` chunks (`ownerId: null`). Added retrieval tests in `server/tests/rag-kb.test.ts`.
- **Files:** `content/kb/{ats-resume-guide,system-design-interview,remote-salary-negotiation,behavioral-star-framework}.md`, `server/src/services/rag/kbLoader.ts`, `server/tests/rag-kb.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` to confirm all 4 markdown guides index cleanly and retrieve top-1 for topic queries.

## 2026-12-19 — Task R.8: Automated RAG Evals Suite in Vitest
- **What changed:** Built `server/tests/rag-evals.test.ts` verifying all 4 automated RAG quality and security gates: Recall@5 >= 1.0 on the labeled `/content/kb` benchmark, groundedness (no hallucinated skills absent from CV), prompt-injection neutralization inside retrieved CV/JD chunks, and 0% cross-user chunk leakage.
- **Files:** `server/tests/rag-evals.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Run `npm.cmd test --workspace=server` and confirm all 4 RAG evals pass offline.

## 2026-12-19 — Task R.9: Local-Only Privacy Mode & External CV Consent Prompt
- **What changed:** Enforced `containsCvData` consent gating inside `AiRouter` (blocking external AI providers whenever a user has not explicitly granted `aiExternalConsent` or has enabled `localOnlyAiMode`) and wired it into `generateGroundedAnswer`. Created `client/src/components/privacy/CvConsentBanner.tsx` mounted in `DashboardShell` prompting users with an uploaded CV to choose **Keep CV 100% Local** or **Allow External AI**. Added integration test `server/tests/rag-privacy-consent.test.ts`. **Stage 3R: RAG is now 100% complete.**
- **Files:** `server/src/services/ai/router.ts`, `server/src/services/rag/grounded.ts`, `client/src/components/privacy/CvConsentBanner.tsx`, `client/src/components/layout/DashboardShell.tsx`, `server/tests/rag-privacy-consent.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Upload a CV on a fresh account, verify the CV Privacy Consent banner appears in the dashboard offering **Keep CV 100% Local** vs **Allow External AI**, and confirm your choice persists in `/dashboard/settings`.

## 2026-12-19 — Task 4.1: Grounded Resume Tailoring with Diff View
- **What changed:** Built `POST /api/ai-tools/resume-diff/:jobId` (`server/src/services/aiFeatures.service.ts`, `aiFeatures.controller.ts`, `aiFeatures.routes.ts`) retrieving the user's own CV chunks via Stage 3R `hybridRetrieve`, generating grounded tailored bullets via `AiRouter` (`containsCvData: true`, zero-key fallback), and returning `original` vs `tailored` diff pairs with `[chunkId]` citations and `missingFromCv`. Updated `JobCard.tsx` to display the grounded diff view. Added test in `server/tests/ai-features-stage4.test.ts`.
- **Files:** `server/src/services/aiFeatures.service.ts`, `server/src/controllers/aiFeatures.controller.ts`, `server/src/routes/{aiFeatures,index}.routes.ts`, `client/src/components/jobs/JobCard.tsx`, `server/tests/ai-features-stage4.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard/jobs`, click **Tailor Resume Bullets** on any job, and inspect the inline red/green Original vs Tailored diff with CV chunk citations.

## 2026-12-19 — Tasks 4.2–4.9: Complete AI Career Studio, RAG Streaming Coach & Job Clipper
- **What changed:** Implemented all remaining Stage 4 AI Features routed through `AiRouter` + Stage 3R RAG (100% functional with zero AI keys): ATS Keyword Gap Analysis (`POST /api/ai-tools/ats-gap`), Grounded Cover Letter & Follow-Up Email Generator (`POST /api/ai-tools/cover-letter`), JD Red-Flag & Salary Analyzer (`POST /api/ai-tools/jd-analyze`), Mock Interview Scored Feedback (`POST /api/ai-tools/mock-interview`), Skill-Gap Learning Roadmap (`POST /api/ai-tools/skill-roadmap`), Application Funnel Analytics (`GET /api/ai-tools/analytics`), RAG-grounded streaming Career Coach (`chat.service.ts` via `AiRouter`), the `/dashboard/ai-studio` workspace, and a zero-permission Job Clipper Bookmarklet (`?clip=<url>` auto-fill on `/dashboard/jobs`). **Stage 4: AI Features is now 100% complete.**
- **Files:** `server/src/services/{aiFeatures,chat}.service.ts`, `server/src/controllers/aiFeatures.controller.ts`, `server/src/routes/aiFeatures.routes.ts`, `client/src/app/dashboard/ai-studio/page.tsx`, `client/src/app/dashboard/jobs/page.tsx`, `client/src/components/layout/DashboardShell.tsx`, `server/tests/ai-features-stage4.test.ts`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/dashboard/ai-studio` and test each tab (ATS Gap, Cover Letter/Follow-Up, JD Analyzer, Mock Interview, Skill Roadmap, Application Funnel, and Job Clipper Bookmarklet); also open `/dashboard/chat` and confirm streaming works even with `HOST_AI_MODE=disabled`.


## 2026-12-19 — Tasks 5.1–5.4: Light-First Design System, 8 Themes, Soft Dusk Mode & Switcher
- **What changed:** Built the light-first CSS design token system in `client/src/app/globals.css` with all 8 accessible themes (`ivory-indigo`, `cocoa-cream`, `crimson-blush`, `royal-lilac`, `emerald-mint`, `ocean-sky`, `sunset-peach`, `rosegold-champagne`) plus a soft muted dusk night palette (`[data-mode="dusk"]`, `#252a36` — never pure black). Configured `next/font/google` (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`) and an inline no-flash `<head>` theme hydration script (`THEME_INIT_SCRIPT`) in `client/src/app/layout.tsx`. Created `client/src/lib/themes.ts`, `client/src/components/theme/ThemeSwitcher.tsx`, and unit tests in `ThemeSwitcher.test.tsx`, and mounted `<ThemeSwitcher />` in both `SiteHeader` and `DashboardShell`. **Stage 5: Design is now 100% complete.**
- **Files:** `client/src/lib/themes.ts`, `client/src/app/globals.css`, `client/src/app/layout.tsx`, `client/src/components/theme/ThemeSwitcher.tsx`, `client/src/components/theme/ThemeSwitcher.test.tsx`, `client/src/components/layout/SiteHeader.tsx`, `client/src/components/layout/DashboardShell.tsx`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/` or `/dashboard`, click the Theme palette button in the top bar to switch across all 8 light-first themes and toggle Day / Dusk mode, then refresh (`Ctrl+R`) to confirm zero theme flash and persistence.


## 2026-12-19 — Tasks 6.1–6.4: 15-Section Home Page, Interactive Theme Playground & Lazy-Loaded GSAP
- **What changed:** Expanded the landing page to all 15 sections: updated the sources strip and KPI counters to reflect all 7+ live remote boards, added the interactive `ThemePlayground` section showcasing all 8 light-first themes and the Day/Dusk toggle live on `/`, added the Security & CV Privacy section (with link to `/ai-transparency`) and the `$0/month` Free-Forever Breakdown table, and refactored `GsapAnimator.tsx` to lazy-load `gsap` and `gsap/ScrollTrigger` dynamically with `prefers-reduced-motion` and mobile (`< 640px`) fallbacks (keeping `/` First Load JS at 132 kB). **Stage 6: Home Page is now 100% complete.**
- **Files:** `client/src/components/landing/ThemePlayground.tsx`, `client/src/components/landing/GsapAnimator.tsx`, `client/src/components/landing/LandingSections.tsx`, `client/src/app/page.tsx`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Open `/`, scroll through all 15 sections, click different palettes and Day/Dusk inside the **Interactive Theme Playground**, and verify animations respect OS "Reduce motion".


## 2026-12-19 — Tasks 7.1–7.4: Performance, Sitemap/Robots/Manifest, Programmatic SEO & Accessibility
- **What changed:** Added dynamic Next.js metadata routes `sitemap.ts`, `robots.ts` (disallowing `/dashboard`, `/admin`, `/api/`), and `manifest.ts`; added `SoftwareApplication` JSON-LD structured data and a keyboard skip-to-main-content link on `/`; created 7 statically prerendered programmatic SEO stack playbooks at `/remote-jobs/[stack]` (`react`, `nextjs`, `nodejs`, `typescript`, `mern`, `shopify`, `ai-engineer`) with unique skills, salary bands, resume tips, interview topics, and `CollectionPage` JSON-LD; added theme-aware `:focus-visible` outlines in `globals.css` and footer cross-links in `SiteFooter.tsx`. Bundle check: `/` is 132 kB First Load JS and `/remote-jobs/[stack]` is 119 kB SSG. **Stage 7: Performance and SEO is now 100% complete.**
- **Files:** `client/src/app/sitemap.ts`, `client/src/app/robots.ts`, `client/src/app/manifest.ts`, `client/src/app/remote-jobs/[stack]/page.tsx`, `client/src/app/page.tsx`, `client/src/app/globals.css`, `client/src/components/layout/SiteFooter.tsx`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Visit `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, and `/remote-jobs/react`, and press `Tab` from the top of `/` to verify the **Skip to main content** link and focus rings.


## 2026-12-19 — Tasks 8.1–8.5: AI Transparency, Security & Secret Audit, Open-Source Community Docs & Launch Kit
- **What changed:** Built the public `/ai-transparency` page (`client/src/app/ai-transparency/page.tsx` + `page.test.tsx`) with a live `/api/health` Router Status badge, free-first provider chain table, disabled paid-adapter disclosure, and CV privacy/grounding guarantees. Added open-source governance files (`LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`) and `docs/LAUNCH.md` (GitHub About/topics, social preview brief, and LinkedIn/Show HN launch drafts). Ran a tracked-file secret scan (0 `.env` files, 0 secrets) and full monorepo verification (`lint`, `typecheck`, **82/82 tests** across server & client, and `build` 27/27 routes). **All 8 Stages of `docs/ROADMAP.md` are now 100% complete!**
- **Files:** `client/src/app/ai-transparency/page.tsx`, `client/src/app/ai-transparency/page.test.tsx`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/{bug_report,feature_request}.md`, `docs/LAUNCH.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`.
- **New env vars:** None.
- **Manual test steps:** Visit `/ai-transparency` to verify the live provider status badge and free-first architecture breakdown; review `docs/LAUNCH.md` when ready to push and announce on GitHub/LinkedIn/HN.


## 2026-12-22 — Career Operating System Upgrade (Phases A–D)
- **What changed:**
  - **Phase A — Career DNA:** Extended `User.ts` with backward-compatible `careerDna` (`experience`, `projects`, `achievements`, `education`, `certifications`, `careerGoals`, `preferredRegions`, `workAuthorization`), added `GET`/`PATCH /api/profile/career-dna` with completeness scoring & Zod validation, created `/dashboard/career-dna`, and added `server/tests/career-dna.test.ts`.
  - **Phase B — Smart Application Management:** Extended `Application.ts` with `recruiterName`, `recruiterEmail`, `reminderNote`, `interviewScheduledAt`, and `followUpDraft`; added `GET /api/tracker/reminders` and `POST /api/tracker/:id/follow-up` (grounded zero-key follow-up draft via `generateCoverLetterOrFollowUp`).
  - **Phase C — Resume Version Manager:** Added `ResumeVersion.ts` (strict `userId` isolation, max 25 versions/user for Atlas M0), `GET/POST/DELETE /api/resumes` & `POST /api/resumes/tailor/:jobId` (grounded CV diff snapshots with `[chunkId]` citations), cascade deletion in `deleteUserAccount`, `/dashboard/resumes` UI (copy/export Markdown), and `server/tests/tracker-resumes.test.ts`.
  - **Phase D — Market Intelligence, Career Gap Predictor & Command Palette:** Upgraded `GET /api/jobs/insights` with `topCompanies`, `byRegion`, and `careerGaps` (comparing verified Career DNA skills against live market demand), added Career Gap Predictor & Active Hiring Companies cards to `/dashboard/insights`, and built the keyboard-accessible `Cmd/Ctrl+K` `CommandPalette` mounted in `DashboardShell`.
- **Verification:** `npm run lint` (`0` errors), `npm run typecheck` (`0` errors), `npm test` (**86/86** passing — 71 server + 15 client), `npm run build` (**35/35** Next.js routes + Express server build).
- **New env vars:** None.
- **Next task:** Push commits `348fa9a` and this Career OS commit to GitHub & Vercel once approved by user, then optionally continue UI polish (Phase 2/3 enhancements).