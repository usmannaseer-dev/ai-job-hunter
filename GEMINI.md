# GEMINI.md — Gemini AI Platform

Instructions for **Gemini in Google Antigravity / VS Code**.

**Autonomous Local Mode Rules**
- Execute **Step 0** through **Phase 8** sequentially WITHOUT pausing for user approval between phases, as long as lint, typecheck, and tests pass for the current phase.
- Do NOT create `docker-compose.yml`, `.github/workflows/`, or run any `docker` or `git` commands.
- Maintain `PROGRESS.md` in the project root. After every completed phase, update `PROGRESS.md` with completed items, test counts, and the next phase to execute.
- Run terminal commands yourself (install, lint, typecheck, test) and fix all errors before moving to the next phase.
- Mock all paid external API calls (Gemini, Veo, Lyria, Paddle/Lemon Squeezy, Google Ads, Playwright) in tests so zero API credits are spent.

## 1. Project
**Name:** gemini-ai-platform  
**What:** Web app powered by Google Gemini with:
- AI chat assistant (streaming SSE + Google Search grounding)
- AI browser agent (completes tasks in a sandboxed browser with human approval)
- Media studio: video (Veo), music (Lyria), images (Gemini image model)
- Subscriptions: Free, Starter ($20/month), Pro ($100/month) with append-only credit ledger
- Google Ads module (AI ad copy + weekly reports)
- Admin panel + AI cost/revenue dashboard

## 2. How You Must Work
- Build **one phase at a time** (section 8). Do not start the next phase until lint, typecheck, and tests pass.
- Keep files small (under ~200 lines). Split when bigger.
- Use TypeScript everywhere. No `any` unless commented why.
- Never invent API keys, IDs, or model names. Read them from env/config.

## 3. Tech Stack (fixed)
- **Runtime:** Node.js 22 LTS, npm workspaces (`["client", "server"]`)
- **Frontend:** React 19 + Vite + TypeScript, React Router, Tailwind CSS + shadcn/ui + lucide-react, TanStack Query + Axios, react-hook-form + zod
- **Backend:** Express + TypeScript (**MVC pattern**), MongoDB + Mongoose, BullMQ + ioredis, `@google/genai`, Playwright, JWT in httpOnly cookies + bcryptjs, zod, pino + pino-http
- **Payments / Ads / Storage:** Paddle or Lemon Squeezy, `google-ads-api`, Google Cloud Storage (mocked/stubbed locally)
- **Testing & Quality:** Vitest + Supertest + `mongodb-memory-server` (server), Vitest + Testing Library (client), ESLint + Prettier, concurrently

Model IDs live in env vars (`GEMINI_TEXT_MODEL`, `GEMINI_AGENT_MODEL`, `GEMINI_IMAGE_MODEL`, `VEO_MODEL`, `LYRIA_MODEL`). Never hard-code them.

## 4. Step 0 — Installation (No Docker, No Git)
1. Check `node -v` (v22.x) and `npm -v`.
2. Initialize root `package.json` with `"private": true` and `"workspaces": ["client", "server"]`, plus `eslint`, `prettier`, and `concurrently`, and root scripts `dev`, `lint`, `typecheck`, `test`.
3. Create React client (`npm create vite@latest client -- --template react-ts`) and install `react-router-dom @tanstack/react-query axios zod react-hook-form @hookform/resolvers lucide-react` and `-D tailwindcss @tailwindcss/vite`. Configure Tailwind Vite plugin, `@` alias, and shadcn/ui.
4. Create Node server (`server/`) and install `express mongoose zod dotenv cors helmet cookie-parser express-rate-limit bcryptjs jsonwebtoken pino pino-http @google/genai bullmq ioredis` and `-D typescript tsx @types/node @types/express @types/cors @types/cookie-parser @types/bcryptjs @types/jsonwebtoken vitest supertest @types/supertest mongodb-memory-server`.
5. Create `server/.env.example`, `client/.env.example`, `server/.env`, and `client/.env` (`VITE_API_URL=http://localhost:5000/api` and a local dev `JWT_SECRET`, leaving `MONGODB_URI`, `REDIS_URL`, and external API keys empty).
6. Make `server/src/config/env.ts`, `db.ts`, and `redis.ts` fail-soft in `development`/`test`: if `MONGODB_URI` or `REDIS_URL` is empty, log a warning and start Express anyway so `GET /api/health` returns `{ status: "ok", db: "pending", redis: "pending" }`.

## 5. MVC Structure (server)
```text
server/src/
├── config/            env.ts (zod), db.ts, redis.ts, gemini.ts, logger.ts, pricing.ts
├── models/            User.ts, Subscription.ts, CreditLedger.ts, AgentTask.ts, Chat.ts, Message.ts, MediaJob.ts, AdsAccount.ts, UsageLog.ts, AuditLog.ts
├── views/             user.view.ts, media.view.ts, chat.view.ts, agent.view.ts
├── controllers/       auth, chat, agent, media, billing, ads, admin (.controller.ts)
├── routes/            auth, chat, agent, media, billing, ads, admin (.routes.ts) + index.ts (/api)
├── services/          auth, credit, billing, storage, ads + gemini/{chat,agent,image,video,music}.service.ts
├── middlewares/       auth.ts, requireRole.ts, validate.ts, rateLimit.ts, error.ts, requireCredits.ts
├── validators/        zod schemas per route
├── jobs/              queues.ts, processors/{agent,video,music,image}.processor.ts
├── utils/             asyncHandler.ts, HttpError.ts, crypto.ts
├── app.ts             builds Express app (no listen)
├── server.ts          connects DB/Redis, starts HTTP server
└── worker.ts          starts BullMQ workers
server/tests/          *.test.ts using mongodb-memory-server & mocks