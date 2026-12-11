# GEMINI.md — AI Job Hunter & Career Intelligence Platform

## Strict Zero-Cost Rules
- Use ONLY free, open-source libraries and permanent free-tier services (Vercel Free, Render Free, MongoDB Atlas M0 Free, Google AI Studio Free Tier, GitHub Actions Free).
- Do NOT add Stripe, Paddle, Twilio, paid OpenAI APIs, Pinecone, paid AWS/GCP services, or any paid third-party SDKs.
- Never commit personal info, passwords, API keys, or `.env` files. Keep all secrets in gitignored `.env` files and provide clean `.env.example` templates.
- Never hard-code Gemini model IDs — always read `GEMINI_TEXT_MODEL` and `GEMINI_FAST_MODEL` from `server/.env`.

## Architecture & Quality
- npm workspaces monorepo: `client/` (Next.js 15 App Router + React 19 + Tailwind CSS v4 + shadcn/ui + Recharts) and `server/` (Express + TypeScript strict MVC + Mongoose + Zod).
- Keep files modular and under ~200 lines. TypeScript strict mode everywhere.
- Mock external HTTP/RSS feeds, `@google/genai`, and `nodemailer` in tests; use `mongodb-memory-server` for database tests so tests run 100% offline at zero cost.
- Run `lint`, `typecheck`, and `test` after every phase and update `PROGRESS.md`.
