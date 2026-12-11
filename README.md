# AI Job Hunter & Career Intelligence Platform

[![Live Frontend (Vercel)](https://img.shields.io/badge/Frontend-Vercel%20Free-black?logo=vercel)](https://your-vercel-app.vercel.app)
[![Live API (Render)](https://img.shields.io/badge/API-Render%20Free-46E3B7?logo=render)](https://your-render-api.onrender.com/api/health)
[![CI Pipeline](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions)](.github/workflows/ci.yml)
[![Zero Cost](https://img.shields.io/badge/Infra%20Cost-%240%2Fmonth-10B981)](#zero-cost-architecture)

A production-grade, **100% zero-cost** full-stack **Senior Software Engineer** job discovery, AI scoring, resume tailoring, and application intelligence platform built with **Next.js 15**, **Express 5 TypeScript MVC**, **MongoDB Atlas M0**, and **Google Gemini AI**.

---

## Problem Statement

Senior engineers targeting remote roles across React, Next.js, Node.js, TypeScript, MERN, Shopify/WordPress, and Cloud/AI waste hours daily sifting through duplicate listings across fragmented boards, rewriting resume bullets manually, and tracking interviews in spreadsheets. **AI Job Hunter** automates daily multi-board aggregation, scores every role against your PDF resume, tailors ATS-aligned bullets without fabricating experience, and auto-generates system design prep briefs when an application reaches the interview stage — all at **\$0/month**.

---

## System Architecture

```mermaid
flowchart LR
  User["Recruiter / Engineer Browser"] --> Vercel["Vercel Hobby (Next.js 15 App Router)"]
  Vercel -->|"/api/* First-Party Rewrite Proxy"| Render["Render Free (Express 5 + TS MVC)"]
  GH["GitHub Actions Cron (06:00 PKT)"] -->|"Wake /api/health + POST /api/scan/run"| Render
  Render --> Atlas["MongoDB Atlas M0 (512 MB + 30d TTL)"]
  Render --> Gemini["Google AI Studio Free Tier (@google/genai)"]
  Render --> Boards["Public Feeds (Remotive, RemoteOK, WWR RSS, Arbeitnow)"]
  Render --> Alerts["HTTPS Alerts (Telegram Bot API + Brevo REST)"]
```

---

## Core Features

- **One-Click Recruiter Demo (`POST /api/auth/demo`)**: Instant authenticated session into a pre-seeded Senior SWE workspace (`demo@aijobhunter.dev`) with scored roles, Kanban cards, interview prep briefs, and market analytics.
- **Multi-Source Daily Scanner + Cross-Board Deduplication**: Aggregates Remotive, RemoteOK, We Work Remotely RSS, and Arbeitnow. Duplicate postings matching `sha256(company + title)` merge apply links into `alternateUrls` instead of creating duplicate documents.
- **Remote Region Extraction**: Normalizes job locations into `Worldwide`, `US`, `EMEA`, and `APAC` with instant filtering on `/dashboard/jobs`.
- **External Job URL Importer (`POST /api/jobs/import-url`)**: Paste any public Greenhouse, Lever, Ashby, or career page URL to sanitize, normalize, AI-score, and add directly to the tracker.
- **AI Match Scoring & ATS Resume Bullet Rewriter**: Evaluates roles 0–100 against your uploaded PDF resume (`pdf-parse`) and generates 3–4 ATS-aligned impact bullets without fabricating experience.
- **Stage-Triggered Interview Prep**: Moving a card to **Interview** on `/dashboard/tracker` automatically generates a structured technical, system-design, and behavioral prep brief.
- **Market Intelligence (Recharts) & SSE Career Coach**: Visualizes top skills, source velocity, and salary bands alongside a Server-Sent Events streaming AI career coach.

---

## Engineering Decisions & Trade-Offs

| Challenge | Solution |
| --- | --- |
| **MongoDB Atlas M0 512 MB Cap** | 30-day TTL indexes (`expireAfterSeconds: 2592000`) on unbookmarked `jobs` (`isBookmarked: false`) and `scanRuns`, 4,000-char description cap, and SHA-256 cross-board URL merging. |
| **Vercel ↔ Render Cross-Domain Cookies** | Next.js `rewrites()` proxies `/api/:path*` to Render so `httpOnly` JWT cookies behave as first-party (`sameSite: 'lax'`) without Safari/Chrome third-party cookie blocking. |
| **Render Free Cold Starts** | Landing page fires a silent `GET /api/health` wake-up ping on mount; `daily-scan.yml` runs a 12-attempt (10s interval) health retry loop before invoking `POST /api/scan/run`. |
| **Render Outbound SMTP Port Blocks** | Alerts use HTTPS REST APIs (**Telegram Bot API** + **Brevo v3 REST API**) instead of blocked SMTP ports (`25`/`465`/`587`). |
| **Zero-Cost LLM Hygiene** | Model IDs are read exclusively from env (`GEMINI_TEXT_MODEL`, `GEMINI_FAST_MODEL`), match scores are cached per `(userId, jobId)`, and all tests mock `@google/genai` + HTTP feeds offline. |

---

## Step-by-Step Deployment Guide (100% Free Tier)

### 1. MongoDB Atlas M0 (Free)
1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user; under **Network Access**, allow `0.0.0.0/0` (required for Render Free dynamic IPs).
3. Copy your `mongodb+srv://...` URI and append `/ai_job_hunter?retryWrites=true&w=majority`.
4. Run `npm run db:init --workspace=server` locally once to sync all TTL and compound indexes.

### 2. Google AI Studio (Free Tier) & Bring Your Own Key (BYOK)
1. Anyone deploying or self-hosting this repository must supply their **own** free API key from [Google AI Studio](https://aistudio.google.com/apikey) (`GEMINI_API_KEY`, `GEMINI_TEXT_MODEL`, `GEMINI_FAST_MODEL`) — no keys or credentials are ever committed to this repository.
2. **Host API Quota Protection (`DAILY_AI_LIMIT`)**: On a shared/demo deployment, non-admin users consuming the host's main `GEMINI_API_KEY` are automatically capped at `DAILY_AI_LIMIT` AI requests/day (default `10`, returning `429 Too Many Requests` once reached).
3. **In-App BYOK (`/dashboard/settings`)**: Any signed-in user can save their own free Google AI Studio API key (encrypted at rest with AES-256-GCM) to unlock **unlimited** AI match scoring, bullet tailoring, interview prep, and career chat without consuming credits from the host account. Admin users (`role: "admin"`) have unlimited access on the host key.

### 3. Render Free (Express API)
1. Create a **New Web Service** connected to this repository:
   - **Root Directory**: `.`
   - **Build Command**: `npm ci && npm run build --workspace=server`
   - **Start Command**: `npm run start --workspace=server`
2. Add Environment Variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `SCAN_SECRET`, `CLIENT_URL` (your Vercel URL), `GEMINI_API_KEY`, `GEMINI_TEXT_MODEL`, `GEMINI_FAST_MODEL`, plus optional `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`.

### 4. Vercel Hobby (Next.js 15 Frontend)
1. Import the repository into [Vercel](https://vercel.com) with **Root Directory** set to `client`.
2. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL=/api`
   - `NEXT_PUBLIC_API_PROXY_TARGET=https://<your-render-service>.onrender.com/api`

### 5. GitHub Actions Secrets (Daily 06:00 PKT Scan)
In **GitHub Repo → Settings → Secrets and variables → Actions**, add:
- `API_URL`: `https://<your-render-service>.onrender.com`
- `SCAN_SECRET`: same random secret set on Render

---

## Local Development & Offline Verification

```bash
npm install
# Configure server/.env (from server/.env.example) and client/.env.local (from client/.env.example)
npm run db:init --workspace=server
npm run dev
```

Run the full quality gate (100% offline, zero API spend):

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
