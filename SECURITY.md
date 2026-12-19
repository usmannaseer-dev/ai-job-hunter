# Security Policy

## Supported Versions
The `main` branch is actively maintained and deployed.

## Reporting a Vulnerability
Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report security issues privately via GitHub Security Advisories on this repository (`Security → Advisories → Report a vulnerability`), including:
- Affected route, component, or file path
- Reproduction steps or proof-of-concept
- Potential impact and suggested fix (if known)

## Security Architecture Highlights
- **Authentication:** `httpOnly` `sameSite: lax` JWT cookies (15-min access token + 30-day SHA-256-hashed rotating refresh token with reuse detection), `bcryptjs` (cost 12), and 5-attempt login lockout.
- **CSRF & Headers:** Double-submit CSRF cookie/header validation on mutating routes, Helmet CSP, strict CORS, MongoDB operator sanitization, HPP guard, and SSRF protection on external URL imports.
- **AI & RAG Safety:** Prompt-injection sanitization with `<untrusted_*>` delimiters, strict per-user `ownerId` vector filtering, explicit CV external-AI consent gate, and AES-256-GCM encryption for BYOK keys.
- **Zero Secrets Policy:** No credentials, tokens, or `.env` files are stored in Git.
