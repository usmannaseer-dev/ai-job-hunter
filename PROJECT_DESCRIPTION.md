# AI Job Hunter & Career Intelligence Platform — Full Project Description

> **Status:** Live in Production · **Infrastructure Cost:** \$0/month · **AI Architecture:** 100% Free-First with Zero-Key Fallback & Optional AES-256-GCM BYOK

## 1. Live URLs & Repository
- **Frontend (Next.js 15 on Vercel):** https://ai-job-hunter-psi-ten.vercel.app
- **Backend API (Express 5 on Vercel Serverless):** https://ai-job-hunter-4bim.vercel.app
- **Health Check:** https://ai-job-hunter-psi-ten.vercel.app/api/health
- **AI Transparency:** https://ai-job-hunter-psi-ten.vercel.app/ai-transparency
- **GitHub Repository:** https://github.com/usmannaseer-dev/ai-job-hunter

---

## 2. What This Project Is
**AI Job Hunter & Career Intelligence Platform** is an open-source, production-grade Senior Software Engineer portfolio application designed to automate remote job discovery across **7 live job boards**, provide grounded **Hybrid RAG** resume tailoring (zero hallucinated skills), deliver an **AI Career Studio**, track applications on a **Kanban board** with stage-triggered interview prep, and offer **8 light-first themes + soft dusk night mode**.

Every core workflow works **100% free with zero API keys** (local rule-based engine + hybrid keyword/vector retrieval). Paid AI providers (OpenAI, Anthropic, Cohere, Voyage) ship as disabled code-only adapters unless an admin or user explicitly supplies their own key.

---

## 3. Tech Stack & Monorepo Architecture

```text
ai-job-hunter/ (npm workspaces monorepo)
├── client/   Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4,
│             8 Light-First Themes + Soft Dusk Mode, Lazy-Loaded GSAP + ScrollTrigger,
│             shadcn/ui primitives, Lucide icons, Recharts, Vitest + Testing Library
├── server/   Node.js 22 LTS, Express 5, TypeScript (strict MVC), Mongoose (MongoDB Atlas M0),
│             Zod, bcryptjs (cost 12), rotating 30-day refresh tokens, double-submit CSRF,
│             Multi-Provider AI Router (Gemini, Groq, OpenRouter :free, Cloudflare, Hugging Face, Local Rule),
│             Hybrid RAG Engine (BM25 + embeddings, RRF, MMR, per-user ownerId isolation),
│             7 Live Job Source Adapters, pdf-parse + native DOCX parser, Vitest + Supertest + mongodb-memory-server
├── content/kb/  Curated Senior SWE career & interview markdown knowledge base indexed for the coach
└── .github/workflows/
              ci.yml (lint + typecheck + test + build on push/PR)
              daily-scan.yml (automated daily scan at 06:00 PKT / 01:00 UTC)
```

---

## 4. Complete Frontend Pages Walkthrough

| Route | Purpose |
| --- | --- |
| `/` | 15-section editorial light-first landing page with lazy-loaded **GSAP + ScrollTrigger** (`prefers-reduced-motion` & mobile fallbacks), **Interactive Theme Playground** (8 light-first palettes + Soft Dusk toggle), 7-board coverage strip, animated KPI counters, Before vs After comparison, feature bento grid, 3-step workflow with optimized `.webp` photography, interactive workspace preview, Privacy & Free-Forever breakdown, FAQ accordion, `SoftwareApplication` JSON-LD, and floating zero-cost **SiteChatWidget**. |
| `/ai-transparency` | Public **AI Transparency** page with live `/api/health` Router Status badge, free-first provider chain table, disabled paid-adapter disclosure, and CV privacy/grounding guarantees. |
| `/remote-jobs/[stack]` | 7 statically prerendered programmatic SEO engineering playbooks (`react`, `nextjs`, `nodejs`, `typescript`, `mern`, `shopify`, `ai-engineer`) with salary bands, core skills, resume checklists, and interview topics. |
| `/about` & `/contact` | Magazine-style About page and Zod-validated, rate-limited Contact Us page (`POST /api/contact`). |
| `/login`, `/register` & `/forgot-password` | Hardened authentication (10+ char strong password policy with live Strength Meter, 6-digit SHA-256-hashed email reset code via Brevo HTTPS API, 15-min `httpOnly` JWT access cookies, 30-day rotating refresh tokens, login lockout, and double-submit CSRF). |
| `/dashboard` | Career Intelligence Overview: indexed jobs, average match score, tracked applications, salary stats, 3-step Guided Career OS Onboarding, Upcoming Follow-Up Reminders, live scan trigger, and global `Cmd/Ctrl+K` Command Palette. |
| `/dashboard/career-dna` | Centralized verified **Career DNA** profile (experience, projects, achievements, education, certifications, goals, preferred regions, work authorization) with live completeness score feeding explainable job matching. |
| `/dashboard/resumes` | **Resume Version Manager** for saving, comparing, copying, and exporting job-specific grounded resume snapshots (`[chunkId]` citations, zero fabrication). |
| `/dashboard/jobs` | Deduplicated feed across **7 live remote boards** (Remotive, RemoteOK, We Work Remotely, Arbeitnow, Jobicy, Himalayas, The Muse) + **External URL Importer** (`?clip=` bookmarklet auto-fill), explainable multi-factor recommendations, semantic search, **Grounded Resume Diff**, and one-click tracking. |
| `/dashboard/ai-studio` | Unified **AI Career Studio** (100% functional with zero AI keys): ATS Keyword Gap Analysis, Grounded Cover Letter & Follow-Up Generator, JD Red-Flag & Salary Analyzer, Company Intelligence, Mock Interview Scored Feedback, Skill-Gap Learning Roadmap, Application Funnel Analytics, and Job Clipper Bookmarklet. |
| `/dashboard/tracker` | Smart Kanban pipeline (`saved → applied → screening → interview → offer → rejected`) with recruiter contact details, follow-up reminder dates, grounded follow-up email drafts, and stage-triggered Technical & System Design Interview Prep Briefs. |
| `/dashboard/insights` | Interactive **Recharts** analytics, **Career Gap Predictor** (comparing Career DNA against live market demand), and **Active Hiring Companies** leaderboard. |
| `/dashboard/chat` | RAG-grounded **Career Coach AI** with real-time Server-Sent Events (SSE) token streaming over your CV + curated `/content/kb` guides. |
| `/dashboard/settings` | Upload PDF or DOCX resume (auto-indexed into per-user RAG chunks), **Delete my CV** (purges vectors immediately), manage encrypted multi-provider personal API keys, toggle **Local-Only CV Privacy Mode** / external AI consent, and password-confirmed **Delete Account**. |
| `/admin` | Role-gated Admin Console (`role: "admin"` seeded from env vars) with AI Provider Vault (masked AES-256-GCM keys, priority, kill switch, connection test), Embedding Provider settings, and AI usage/error observability charts. |

---

## 5. Multi-Provider AI Router & Hybrid RAG Engine
1. **Free-First AI Router (`server/src/services/ai/router.ts`):**
   - Fallback chain across free providers (Gemini, Groq, OpenRouter `:free` enforced, Cloudflare Workers AI, Hugging Face) down to the always-available **Local Rule-Based Engine** (`zero keys`).
   - Includes exponential backoff, per-provider circuit breaker, MongoDB TTL response cache, daily quotas, task-based model tiering (`fast` vs `strong`), and global kill switch.
2. **Hybrid RAG (`server/src/services/rag/`):**
   - Local-first embeddings (Transformers.js dynamic loader + 256-dim deterministic fallback) with model/dimension tracking and automatic stale-model re-indexing.
   - Hybrid BM25-like keyword + vector cosine search fused with **Reciprocal Rank Fusion (RRF)** and **Maximal Marginal Relevance (MMR)**.
   - Strict `ownerId` isolation verified at 0% cross-user leakage, explicit CV consent gating, delimited `<untrusted_chunk>` prompt-injection defense, and grounded `[chunkId]` citations (`"not found in your CV"` when evidence is absent).

---

## 6. MongoDB Atlas M0 (512 MB Free Tier) Engineering
- **Cross-Board Deduplication:** Normalized `fingerprint = sha256(company + title)` merges duplicate listings across all 7 boards into one document's `alternateUrls`.
- **30-Day TTL Auto-Cleanup:** Unbookmarked `jobs`, `scanruns`, `aicalllogs`, `airesponsecaches`, and expired `refreshtokens` auto-expire cleanly so storage remains well within Atlas M0's 512 MB free tier.
- **Verification:** 82 automated Vitest tests (67 server + 15 client) covering auth, rotating refresh tokens, CSRF, RBAC/IDOR, RAG Recall@5, groundedness, prompt-injection defense, and UI flows, plus Next.js static & SSG production build (27 routes, `/` First Load JS: 132 kB).
