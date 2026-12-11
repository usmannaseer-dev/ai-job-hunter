# HOST_API_GUIDE.md — How AI Job Hunter Uses APIs & How to Control Cost

## Current Status: Host AI API is STOPPED (`HOST_AI_MODE=disabled`)
- Your main `GEMINI_API_KEY` has been **disabled on Vercel** (`HOST_AI_MODE=disabled` and `GEMINI_API_KEY` cleared from Vercel production).
- **Zero credits or API calls** can be consumed from your main Google account right now.
- All non-AI features of your live site (`https://ai-job-hunter-psi-ten.vercel.app`) continue to work normally for free!

---

## 1. What Works Without Any AI API (100% Free, Zero Credits)
These features use only your free MongoDB Atlas M0 database and free public job feeds:
- **Landing Page & One-Click Recruiter Demo** (`POST /api/auth/demo`) — pre-seeded demo account, jobs, scores, and interview prep card.
- **User Registration, Login & Persistent Sessions** (`/register`, `/login`, `httpOnly` JWT cookies).
- **Multi-Source Job Scanner** (`Scan Now` / GitHub Actions `daily-scan.yml`) — fetches free public JSON/RSS feeds from **Remotive, RemoteOK, We Work Remotely, and Arbeitnow** with SHA-256 deduplication and `remoteRegion` extraction.
- **Job Feed Filtering & Search** (`/dashboard/jobs`) — keyword search, source filter, region filter (`Worldwide`, `US`, `EMEA`, `APAC`).
- **External Job URL Importer** (`POST /api/jobs/import-url`) — scrapes, normalizes, and saves jobs to your tracker (skips AI scoring when host AI is disabled).
- **Kanban Application Tracker** (`/dashboard/tracker`) — move roles across `Saved → Applied → Screening → Interview → Offer → Rejected` (when host AI is disabled, moving to `Interview` falls back to a clean built-in template brief at zero API cost).
- **Market Insights Dashboard** (`/dashboard/insights`) — Recharts charts for top skills, job sources, and salary bands.
- **PDF Resume Upload & Skill Extraction** (`/dashboard/settings`) — runs locally via `pdf-parse` with zero AI calls.

---

## 2. The Only 4 Endpoints That Call Gemini AI
| Endpoint | Feature |
| --- | --- |
| `POST /api/match/:jobId` | AI Match Score (0–100) + matched/missing skills |
| `POST /api/match/:jobId/tailor-bullets` | ATS Resume Bullet Rewriter |
| `PATCH /api/tracker/:id` (to `interview`) | AI-personalized Interview Prep Brief (falls back to free template if AI is off) |
| `POST /api/chat/stream` | Career Coach AI (SSE Streaming) |

> **Important:** Any visitor who wants to test those 4 AI features while your host API is disabled can paste **their own** free Google AI Studio API key under **`/dashboard/settings` → Bring Your Own Gemini API Key (BYOK)**. Their key is encrypted with AES-256-GCM and uses **their** Google quota, never yours.

---

## 3. How to Enable Host AI for Admins Only (Whenever You Decide)

The backend already supports 3 built-in modes via the `HOST_AI_MODE` environment variable — **no code changes needed**:

| `HOST_AI_MODE` | Who can use your host `GEMINI_API_KEY`? |
| --- | --- |
| **`disabled`** *(Active now)* | **Nobody.** Zero calls from your main account. Visitors must use their own BYOK key. |
| **`admin_only`** | **Only users with `role: "admin"`** in MongoDB. Regular users get `403` and are asked to enter their own BYOK key. |
| **`limited`** | Admins get unlimited calls; regular users get up to `DAILY_AI_LIMIT` (default `10`) calls/day. |

### Steps to Turn On `admin_only` Mode Later:
1. **Make your own account an Admin in MongoDB Atlas:**
   - Open MongoDB Atlas → **Data Explorer** → `gemini_ai_platform` → `users` collection.
   - Find your user document and change `"role": "user"` to `"role": "admin"` → **Update**.
2. **Enable in Vercel (`ai-job-hunter-4bim` → Settings → Environment Variables):**
   - Set `HOST_AI_MODE` = `admin_only`
   - Set `GEMINI_API_KEY` = your Google AI Studio key (from https://aistudio.google.com/apikey)
   - Click **Deployments → Redeploy**.

---

## 4. Security Checklist
- Never commit `server/.env` or `client/.env.local` to Git (already excluded by `.gitignore`).
- Always keep real keys only in Vercel/Render Environment Variables or your local gitignored `.env` file.
