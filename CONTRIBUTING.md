# Contributing to AI Job Hunter

Thank you for your interest in contributing to **AI Job Hunter**! This project is open-source and 100% free-tier first.

## Core Engineering Principles
1. **Free-First by Default:** Every feature must work with zero paid API keys (local rule-based / keyword fallback). Paid AI providers must remain code-only, opt-in BYOK adapters.
2. **Zero Secrets:** Never commit `.env` files, API keys, credentials, or personal tokens. Only update `.env.example` with placeholder names.
3. **Strict TypeScript & Validation:** No `any`. Validate all request inputs with Zod.
4. **Security & Privacy:** Treat job descriptions and CV text as untrusted input, filter all RAG queries by `ownerId`, and preserve CSRF + RBAC + rate limits.
5. **Light-First Design:** Respect all 8 light-first themes and the soft dusk night mode (no pure black palettes).

## Local Development Setup
```bash
npm install
npm run dev
```

## Verification Before Opening a PR
All PRs must pass lint, typecheck, unit/integration tests, and production builds:
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Commit Style
Use conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
