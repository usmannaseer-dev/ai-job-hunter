# System Design Interview Playbook for Senior Engineers

## Structured 45-Minute Flow
1. Clarify functional and non-functional requirements (scale, latency targets, consistency, cost constraints) in the first 5 minutes.
2. Estimate traffic, storage, and bandwidth with back-of-the-envelope math.
3. Sketch the high-level architecture (client, API gateway, stateless services, database, cache, async queue).
4. Deep-dive on bottlenecks: indexing, sharding, caching invalidation, idempotency, rate limiting, and circuit breakers.

## High-Signal Trade-Offs
- Always state why you chose a database or caching pattern and what fails under load.
- Mention observability (metrics, structured logs, traces) and graceful degradation.
