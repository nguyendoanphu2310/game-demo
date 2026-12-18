# 2026121801 — API Gateway skeleton (Fastify)

- **Mã task:** 2026121801
- **Status:** APPROVED
- **Risk:** MEDIUM — driver: blast radius/structure (first code; sets the monorepo layout every later service follows). Reversible: nothing exists yet and nothing merges without the Architect. No money, identity, auth or personal data.
- **Class:** SOFT (layout and library choices; revisable before other services depend on them)
- **AI-OS:** 1.4.0
- **Approval:** Architect's explicit instruction, 2026-12-18 (project thread "Dựng khung API Gateway Fastify"): "Làm API Gateway trước đi, làm cái khung trước … API Gateway thì mình sẽ dùng Fastify … sau này mình sẽ dùng Docker". The layout (one Dockerfile per deployable service, `services/<name>/Dockerfile`, root build context, multi-stage, root compose) was stated to the Architect in the same exchange. Final acceptance of the layout = Architect's merge of the PR.

## 1. Requirement

Build the skeleton of the API Gateway: a Fastify + TypeScript service that is the single HTTP entry
point of the demo system, ready to route `/api/<service>/*` to backend services that will be added
later, and buildable as its own Docker image. No business logic, no auth, no database.

Acceptance criteria:

- AC1. Given the repo, when `npm ci && npm run build` runs at the root, then it exits 0 and emits `services/gateway/dist/server.js`.
- AC2. Given the gateway running, when `GET /health/live` is called, then it answers 200 `{"status":"ok"}`.
- AC3. Given the gateway running, when `GET /health/ready` is called, then it answers 200 with the list of configured upstreams.
- AC4. Given `GATEWAY_UPSTREAMS=auth=<url>`, when `GET /api/auth/<path>` is called, then the request reaches the upstream at `<url>/<path>` and its response is returned unchanged.
- AC5. Given an unknown route, when it is called, then the gateway answers 404 with a JSON error body and no stack trace.
- AC6. Given any request, when it is answered, then the response carries an `x-request-id` header (the caller's value if sent, a generated UUID otherwise), and the same id is forwarded upstream.
- AC7. Given an invalid env (e.g. `PORT=abc`, malformed `GATEWAY_UPSTREAMS`), when the process starts, then it exits non-zero with a message naming the bad variable.
- AC8. Given SIGTERM, when the gateway is running, then it stops accepting connections, closes and exits 0.
- AC9. Given more than `RATE_LIMIT_MAX` requests per window from one client, when the next arrives, then it answers 429.
- AC10. Given Docker, when `docker build -f services/gateway/Dockerfile .` runs from the root, then the image builds, runs as a non-root user, and contains no devDependencies or TypeScript sources.

## 2. Context read

- Structure gate (`project-structure.md` § 3): passed, no path missing.
- `CLAUDE.md`, `.ai/CONTEXT.md` § 0–4, `.ai/CURRENT.md`, `.ai/INVARIANTS.md` ("None ratified yet"), `.ai/DECISIONS.md` ("None locked yet"), `.ai/BOUNDARIES.md` ("No modules yet"), `.dockerignore`, `.gitignore`, `.github/pull_request_template.md`, `AI-OS/README.md` § 3, `AI-OS/CORE/RULES.md`, `AI-OS/CORE/DECISION_POLICY.md` § 5–6.
- Routing rows matched (`.ai/CONTEXT.md` § 2): "Any plan".
- Work in flight: none. `origin/main` = 2f36d64; no `docs/tasks/`, no `TODO.md` on any branch.
- Existing logic to reuse: none (no code in repo).
- `.dockerignore` excludes `*.md`, `docs/`, `.ai/`, `AI-OS/` — compatible with a root build context.

## 3. Known / Inferred / Unknown

- KNOWN: Fastify for the gateway; Docker for deployment (Architect). Node 22 in the dev container.
- INFERRED: Node.js + TypeScript backend (Architect's stated stack in user preferences; U-1 not locked). npm workspaces monorepo (simplest tool that ships with Node; no extra install).
- UNKNOWN: the "plan" the Architect referred to is not in the repo; the skeleton follows the layout stated in-thread. Downstream services, their ports and names (U-3). Verification gate (U-2): this task proposes `npm run build && npm test`.

## 4. Impact

New files only: root `package.json`, `package-lock.json`, `tsconfig.base.json`, `docker-compose.yml`, `services/gateway/**`, this task file, `TODO.md`, `.ai/CURRENT.md`. No existing code, contract or data.

## 5. Plan

1. Root npm workspace (`services/*`, `packages/*`), `tsconfig.base.json` (strict, NodeNext).
2. `services/gateway/src`: `config.ts` (env parse + fail fast), `app.ts` (`buildApp(config)` factory, testable with `inject`), `server.ts` (listen + graceful shutdown), `routes/health.ts`, `plugins/proxy.ts` (`@fastify/http-proxy` per upstream), `plugins/errors.ts` (JSON 404/500, no stack).
3. Security/edge defaults: `@fastify/helmet`, `@fastify/cors` (origins from env), `@fastify/rate-limit` (in-memory now; Redis store when a 2nd replica exists), body limit, request id via `x-request-id`.
4. Tests with `node:test` via `tsx` (no framework dependency).
5. `services/gateway/Dockerfile`: multi-stage, root context, `npm ci` → build → `npm prune --omit=dev`; runtime `node:22-alpine`, `USER node`, healthcheck.
6. Root `docker-compose.yml` with the gateway only; MySQL/Redis/RabbitMQ join when the first service needs them (no unused containers).

Reuse: nothing exists; new code.
Alternatives: pnpm/Turborepo (rejected for now: extra tooling for one service); Nx (too heavy); one Dockerfile per internal module (rejected: modules inside one process share one image).
Verification: `npm run build`, `npm test` (covers AC2–AC7, AC9 via `inject` + a real local upstream), a manual SIGTERM run (AC8), `docker build` (AC10) where a daemon is available.
