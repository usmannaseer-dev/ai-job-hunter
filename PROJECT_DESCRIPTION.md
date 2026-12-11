# AI Job Hunter & Career Intelligence Platform — Full Project Description

> **Status:** Live in Production · **Infrastructure Cost:** \$0/month · **Host AI API:** Currently Paused (`HOST_AI_MODE=disabled`, zero credits consumed)

## 1. Live URLs & Repository
- **Frontend (Next.js 15 on Vercel):** https://ai-job-hunter-psi-ten.vercel.app
- **Backend API (Express 5 on Vercel Serverless):** https://ai-job-hunter-4bim.vercel.app
- **Health Check:** https://ai-job-hunter-psi-ten.vercel.app/api/health
- **GitHub Repository:** https://github.com/usmannaseer-dev/ai-job-hunter

---

## 2. What This Project Is
**AI Job Hunter & Career Intelligence Platform** is a full-stack Senior Software Engineer portfolio application designed to automate remote job discovery, resume-to-job AI scoring, ATS bullet tailoring, interview preparation, and career market analytics for roles across **React, Next.js, Node.js, TypeScript, MERN, Shopify/WordPress, and Cloud/AI**.

Every single service and dependency is **100% free and open-source** (no Stripe, no Paddle, no paid OpenAI/Pinecone/AWS services, no credit card required).

---

## 3. Tech Stack & Monorepo Architecture

```text
ai-job-hunter/ (npm workspaces monorepo)
├── client/   Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4,
│             shadcn/ui primitives, Lucide icons, Recharts, Vitest + Testing Library
├── server/   Node.js 22 LTS, Express 5, TypeScript (strict MVC), Mongoose (MongoDB Atlas M0),
│             Zod, bcryptjs, jsonwebtoken (httpOnly cookies), helmet, cors, pino,
│             rss-parser, node-cron, pdf-parse, @google/genai, Vitest + Supertest + mongodb-memory-server
└── .github/workflows/
              ci.yml (lint + typecheck + test + build on push/PR)
              daily-scan.yml (automated daily scan at 06:00 PKT / 01:00 UTC)
```

---

## 4. Complete Frontend Pages Walkthrough

| Route | Purpose |
| --- | --- |
| `/` | Multi-section editorial **light-theme** landing page with **GSAP + ScrollTrigger** animations and a floating **Automated Webapp Chat Widget** (`SiteChatWidget.tsx`, zero API cost): split hero with floating match card & live `/api/health` wake-up badge, board coverage & animated KPI counter strip, Before vs. After comparison, 6-card feature showcase, 3-step workflow with `.webp` photography, architecture transparency section, About/stacks preview, senior engineer testimonials, interactive tabbed workspace preview, interactive FAQ accordion, and closing CTA. |
| `/about` | Dedicated magazine-style **About** page covering the origin story, engineering principles, zero-cost architecture, and open-source transparency. |
| `/contact` | Clean **Contact Us** page with direct inquiry cards and a Zod-validated, rate-limited form connected to `POST /api/contact` (stored in MongoDB with 90-day TTL). |
| `/login` & `/register` | Zod-validated authentication pages using `httpOnly` JWT cookies proxied as first-party cookies via Next.js `rewrites()`. |
| `/dashboard` | Career Intelligence Overview: indexed job count, average AI match score, tracked applications count, average max salary, live **Run Live Scan** button, top AI matches, and top in-demand skills. |
| `/dashboard/jobs` | Deduplicated job feed with keyword search, source filter (`remotive`, `remoteok`, `weworkremotely`, `arbeitnow`, `imported`), **Remote Region** filter (`Worldwide`, `US`, `EMEA`, `APAC`), **Import Job URL** bar (Greenhouse/Lever/Ashby/career pages), **AI Match Score**, **Tailor Resume Bullets**, **Track**, and **Apply** actions. |
| `/dashboard/tracker` | Application pipeline tracker across `saved → applied → screening → interview → offer → rejected`. Moving a card to **Interview** automatically generates and displays a structured **Technical & System Design Interview Prep Brief**. |
| `/dashboard/insights` | Interactive **Recharts** analytics: Top In-Demand Skills bar chart, Jobs by Source pie chart, and salary benchmarks. |
| `/dashboard/chat` | **Career Coach AI** with real-time Server-Sent Events (SSE) token streaming grounded in your profile skills and uploaded resume. |
| `/dashboard/settings` | Upload PDF/TXT resume (`pdf-parse` auto-extracts skills locally), edit headline/skills/min salary/alert preferences, and **Bring Your Own Gemini API Key (BYOK)** with live daily quota badge. |

---

## 5. Complete Backend MVC API Reference (`/api`)

### Health & Authentication
- `GET /api/health` — Returns `{ status: "ok", service: "ai-job-hunter", db: "connected" | "pending" | "error" }`.
- `POST /api/auth/register` — Creates user with bcrypt-hashed password and sets `httpOnly` JWT cookie.
- `POST /api/auth/login` — Authenticates user and sets `httpOnly` JWT cookie.
- `POST /api/auth/demo` — Idempotently seeds `demo@aijobhunter.dev` with realistic Senior SWE jobs, match scores, and Kanban cards, then signs in with one click.
- `POST /api/auth/logout` — Clears auth cookie.
- `GET /api/auth/me` — Returns sanitized current user profile + `aiQuota` status.

### Profile, Resume & BYOK
- `GET /api/profile` — Returns user profile.
- `PATCH /api/profile` — Updates career preferences and optionally saves (`geminiApiKey`, encrypted with AES-256-GCM) or clears (`clearGeminiApiKey: true`) a personal Gemini API key.
- `POST /api/profile/resume` — Accepts `.pdf` or `.txt` upload (`multer` memory storage), extracts text via `pdf-parse`, and merges detected technical skills into the user profile (zero AI calls).

### Multi-Source Job Scanner & Feed
- `POST /api/scan/run` (and `/api/scan/trigger`) — Protected by `x-scan-secret` header; called daily by GitHub Actions. Fetches Remotive, RemoteOK, We Work Remotely RSS, and Arbeitnow in parallel, deduplicates via `sha256(company + title)` merging duplicate apply URLs into `alternateUrls`, and logs a `ScanRun`.
- `POST /api/scan/manual` — Authenticated manual scan trigger from the dashboard.
- `GET /api/scan/runs` — Returns recent scan history.
- `GET /api/jobs` — Searchable, paginated job feed supporting `q`, `source`, `tag`, `remote`, `remoteRegion`, `minSalary`, attaching cached `matchScore`.
- `POST /api/jobs/import-url` — Scrapes any public job URL, strips HTML, normalizes title/company/region/skills/salary, optionally scores, and adds directly to the tracker.
- `GET /api/jobs/insights` — MongoDB aggregation pipeline returning total jobs, counts by source, top 10 skills, and average salary range.
- `GET /api/jobs/:id` — Single job detail.

### AI Intelligence, Tracker & Career Chat
- `POST /api/match/:jobId` — Scores job 0–100 against candidate profile & resume using Gemini AI, caching result in `MatchScore`.
- `POST /api/match/:jobId/tailor-bullets` — Rewrites 3–4 ATS-aligned resume impact bullets without fabricating experience.
- `GET /api/match` — Lists cached match scores.
- `GET /api/tracker`, `POST /api/tracker`, `PATCH /api/tracker/:id`, `DELETE /api/tracker/:id` — Full CRUD for application pipeline. Bookmarking a job sets `Job.isBookmarked = true` (protecting it from 30-day TTL cleanup). Moving to `interview` auto-generates `interviewPrep`.
- `GET /api/chat/messages`, `DELETE /api/chat/messages`, `POST /api/chat/stream` — Persistent chat history and SSE-streaming career coach.
- `POST /api/contact` — Rate-limited, Zod-validated public contact endpoint storing inquiries in `contactmessages` with 90-day TTL.

### Optimized Visual Assets (`client/public/images/`)
- `hero-workspace.webp` (~80 KB), `workflow-desk.webp` (~61 KB), and `about-studio.webp` (~42 KB) — candid, documentary-style editorial photography optimized via `sharp` to lightweight `.webp` for fast Core Web Vitals.

---

## 6. MongoDB Atlas M0 (512 MB Free Tier) Engineering
The database uses 6 Mongoose models (`users`, `jobs`, `scanruns`, `matchscores`, `applications`, `chatmessages`) tuned specifically to stay permanently within MongoDB Atlas M0's free 512 MB limit:
1. **Connection Pool Tuning (`db.ts`)**: `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`.
2. **Cross-Board Deduplication**: Unique `fingerprint = sha256(company + title)` merges duplicate listings from multiple boards into a single document's `alternateUrls` array.
3. **30-Day TTL Auto-Cleanup**:
   - Unbookmarked `jobs` (`isBookmarked: false`) auto-expire after 30 days (`expireAfterSeconds: 2592000`).
   - `scanruns` auto-expire after 30 days.
   - Jobs saved to a user's tracker have `isBookmarked: true` so they are never deleted.
4. **4,000-Character Description Cap**: HTML-stripped descriptions are capped at 4,000 chars to keep documents compact.
5. **Compound Query Indexes**: `{ userId: 1, jobId: 1 }` on `MatchScore`, `{ userId: 1, status: 1, updatedAt: -1 }` on `Application`, `{ userId: 1, createdAt: -1 }` on `ChatMessage`.

---

## 7. API Cost Control, BYOK & How to Enable Admin-Only AI Later

### Current State: Host AI API is STOPPED
- `HOST_AI_MODE=disabled` is active and `GEMINI_API_KEY` is blank on Vercel (`ai-job-hunter-4bim`) and in local `server/.env`.
- **Zero credits** can be consumed from your main Google account.
- Every non-AI feature (demo, auth, job scanner, filters, URL importer, Kanban tracker, Recharts insights, PDF resume parser) works 100% free.

### Built-In `HOST_AI_MODE` Options (Zero Code Changes Needed)
| Mode | Behavior |
| --- | --- |
| `disabled` *(Current)* | Blocks all host API calls (`503`). Visitors can still use their own BYOK key in `/dashboard/settings`. |
| `admin_only` | Only users with `role: "admin"` in MongoDB can use your host `GEMINI_API_KEY`. All other users get `403` and are guided to enter their own free BYOK key. |
| `limited` | Admins get unlimited calls; regular users get up to `DAILY_AI_LIMIT` (default `10`) calls/day before hitting `429`. |

### How to Turn On `admin_only` Later (2 Steps)
1. In **MongoDB Atlas → Data Explorer → `users`**, set `"role": "admin"` on your personal account.
2. In **Vercel (`ai-job-hunter-4bim`) → Settings → Environment Variables**, set `HOST_AI_MODE=admin_only` and add your `GEMINI_API_KEY`, then click **Redeploy**.

---

## 8. Security & Zero-Secret Git Hygiene
- `.gitignore` (root, `client/`, `server/`) excludes all `.env` and `.env.*` files while keeping `.env.example` templates tracked.
- Real credentials (`MONGODB_URI`, `JWT_SECRET`, `SCAN_SECRET`, `GEMINI_API_KEY`) exist **only** in Vercel's encrypted Environment Variables and your local gitignored `server/.env`.
- User BYOK keys are encrypted with **AES-256-GCM** before saving to MongoDB and are never returned in API responses.
- Alerts use HTTPS REST APIs (**Telegram Bot API** and **Brevo v3 REST API**) instead of SMTP ports blocked by free hosts.

---

## 9. Testing & CI/CD
- **Offline Test Suite (16 tests total, \$0 API cost):**
  - **Server (6 files, 10 tests):** Vitest + Supertest + `mongodb-memory-server` with mocked RSS/HTTP feeds, mocked `@google/genai`, mocked `pdf-parse`, and mocked Telegram/Brevo HTTPS calls.
  - **Client (6 files, 6 tests):** Vitest + React Testing Library covering landing page demo/wake-up, login validation, job feed/region filter/URL importer, tracker interview prep brief, SSE career chat, and profile/BYOK settings.
- **GitHub Actions:**
  - `ci.yml`: Runs `lint`, `typecheck`, `test`, and `build` across both `server` and `client` on every push/PR.
  - `daily-scan.yml`: Runs daily at `06:00 PKT` (`01:00 UTC`) with a 12-attempt health wake-up loop before triggering `POST /api/scan/run`.

---

## 10. Portfolio Interview Talking Points
When presenting this project in Senior Software Engineer interviews, highlight:
1. **First-Party Cookie Architecture Across Split Hosts:** Using Next.js `rewrites()` as a same-origin proxy so `httpOnly` `sameSite: 'lax'` JWT cookies work reliably between Vercel and Render/Serverless without exposing tokens to `localStorage`/XSS.
2. **Designing for Hard Free-Tier Constraints:** Staying under MongoDB Atlas M0's 512 MB cap via partial TTL indexes (`isBookmarked: false`), SHA-256 cross-board deduplication, and payload caps.
3. **LLM Cost & Abuse Prevention:** Built-in `HOST_AI_MODE` kill-switch (`disabled`/`admin_only`/`limited`), per-user UTC daily quotas, MongoDB `MatchScore` caching, and AES-256-GCM encrypted BYOK keys.
4. **Offline-First Deterministic Testing:** Full integration testing of Express MVC + Mongoose + SSE streaming + multi-board deduplication using `mongodb-memory-server` and dependency-injected adapters with zero external network flakiness.
