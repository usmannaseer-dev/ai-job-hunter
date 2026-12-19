# ROADMAP (agent: do the first unchecked task, one per cycle)

## Stage 1: Security and Accounts
- [x] 1.1 Audit repo: security review, dependency audit, list findings in docs/AUDIT.md (no code changes)
- [x] 1.2 Express hardening: helmet/CSP, strict CORS, rate limits, mongo-sanitize, hpp, Zod, central error handler
- [x] 1.3 CSRF protection, password hashing review, login lockout, audit-log collection (TTL)
- [x] 1.4 30-day persistent login: access token + rotating hashed refresh token, logout, logout-all-devices
- [x] 1.5 RBAC (user/admin), IDOR fixes on every query, admin seeded from env, basic /admin page
- [x] 1.6 Delete account with password confirm and cascade deletion
- [x] 1.7 Next.js middleware.ts route protection and security headers

## Stage 2: AI Layer (free first)
- [x] 2.1 Competitor research summary -> docs/RESEARCH.md (feature matrix + prioritized roadmap)
- [x] 2.2 Provider interface + adapters (Gemini, Groq, OpenRouter free models, Cloudflare Workers AI, Hugging Face) + rule-based fallback
- [x] 2.3 Router: fallback chain, backoff, circuit breaker, response cache (TTL), quotas, kill switch
- [x] 2.4 Admin "AI Providers" page: add/rotate/delete encrypted keys (masked), test connection, priority, usage stats
- [x] 2.5 User settings: personal keys, delete keys, consent for sending CV to external AI
- [x] 2.6 Versioned prompt library with Zod JSON schemas and injection defenses
- [ ] 2.7 Task-based model routing (cheap for classify/extract, strong for writing), token budgeting, SSE streaming helper
- [ ] 2.8 Paid adapters as code only (OpenAI, Anthropic), disabled until a key is added; no keys in repo
- [ ] 2.9 AI call observability (TTL collection, no prompt content or keys) and admin usage/error charts

## Stage 3: Jobs and CV
- [ ] 3.1 Provider adapter pattern for job sources; keep dedupe and TTL
- [ ] 3.2 Add free sources (Jobicy, Himalayas, The Muse; verify terms) with source attribution and health status
- [ ] 3.3 Filters, search, pagination, "posted within"
- [ ] 3.4 Optional CV upload (PDF/DOCX), editable parsed profile, delete-my-CV
- [ ] 3.5 Match scoring and recommendations using the profile

## Stage 3R: RAG (read docs/AI_ARCHITECTURE.md first)
- [ ] R.1 Embedding provider chain: local Transformers.js model + free API + optional paid adapters; admin "Embedding Providers" section
- [ ] R.2 Chunking pipeline, documents/chunks schema, ownerId + TTL indexes, storage budget report
- [ ] R.3 Index CV on upload and jobs on sync; re-index when the embedding model changes; delete-my-CV removes vectors
- [ ] R.4 Hybrid retrieval (keyword + vector, reciprocal rank fusion, MMR), per-user isolation tests
- [ ] R.5 Grounded generation helper: delimited context, citations, "not found in your CV" behavior
- [ ] R.6 Semantic job search and "jobs like this" recommendations
- [ ] R.7 Curated knowledge base in /content/kb (our own written interview and career guides) indexed for the coach
- [ ] R.8 Evals in Vitest: recall@5, groundedness, prompt-injection, cross-user isolation
- [ ] R.9 Local-only privacy mode and consent prompt before sending CV text to external providers

## Stage 4: AI Features (all use the router; CV-based ones use RAG from Stage 3R)
- [ ] 4.1 Resume tailoring with grounded diff view
- [ ] 4.2 ATS keyword score and gap analysis
- [ ] 4.3 Cover letter and follow-up email generator
- [ ] 4.4 Job-description analyzer (red flags, seniority, salary estimate)
- [ ] 4.5 Mock interview with scored feedback
- [ ] 4.6 Skill-gap learning roadmap
- [ ] 4.7 Application analytics dashboard
- [ ] 4.8 AI career coach chat (streaming)
- [ ] 4.9 Job clipper (bookmarklet or MV3 extension)

## Stage 5: Design
- [ ] 5.1 Design tokens, font setup, component library in /components/ui
- [ ] 5.2 8 light-first themes + theme switcher (no flash): Ivory & Indigo, Cocoa Brown & Cream, Crimson Red & Blush, Royal Purple & Lilac, Emerald & Mint, Ocean Teal & Sky, Sunset Orange & Peach, Rose Gold & Champagne
- [ ] 5.3 Day/Night toggle (soft dusk night mode, not black)
- [ ] 5.4 Redesign navbar, footer, auth, dashboard, job cards, Kanban, settings

## Stage 6: Home Page (15 sections)
- [ ] 6.1 Sections 1-5: animated hero, sources marquee, stats counters, problem vs solution, feature bento grid
- [ ] 6.2 Sections 6-10: how-it-works scroll story, AI match demo, CV import showcase, Kanban preview, theme playground
- [ ] 6.3 Sections 11-15: security/privacy, tech stack, free-forever breakdown, testimonials + FAQ, final CTA + footer
- [ ] 6.4 GSAP + ScrollTrigger + Lenis + page transitions with reduced-motion and mobile fallbacks

## Stage 7: Performance and SEO
- [ ] 7.1 Performance pass: code-splitting, images, fonts, bundle analysis, Lighthouse report
- [ ] 7.2 Metadata, OG images, JSON-LD, sitemap, robots, manifest, noindex private routes
- [ ] 7.3 Programmatic SEO pages (/remote-jobs/react etc.) with unique content
- [ ] 7.4 Accessibility pass to 100

## Stage 8: Quality and Launch
- [ ] 8.1 Tests: prompt-injection, hallucination check, auth/IDOR, rate limits (Vitest)
- [ ] 8.2 AI transparency page and provider status badge
- [ ] 8.3 Secret scan of repo and git history
- [ ] 8.4 README, LICENSE, CONTRIBUTING, SECURITY.md, issue templates, CI workflow, dependabot
- [ ] 8.5 GitHub About/topics, social preview, launch post drafts
