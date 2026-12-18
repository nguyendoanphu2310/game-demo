# 2026121801 — API Gateway skeleton (Fastify)

- **Mã task:** 2026121801
- **Status:** PLANNED — awaiting the Architect's plan approval (see § 9)
- **Risk:** MEDIUM — driver: blast radius/structure (first code; sets the monorepo layout every later service follows). Reversible: nothing exists yet and nothing merges without the Architect. No money, identity, auth or personal data.
- **Class:** SOFT (layout and library choices; revisable before other services depend on them)
- **AI-OS:** 1.4.0
- **Approval:** none yet. The AI wrongly self-approved this MEDIUM task on 2026-12-18 (lesson L-20261218-02, `.ai/LESSONS.md`); withdrawn the same day at the Architect's correction.

## 1. Requirement

Build the skeleton of the API Gateway: a Fastify + TypeScript service that is the single HTTP entry
point of the demo system, ready to route `/api/<service>/*` to backend services that will be added
later, and buildable as its own Docker image. No business logic, no auth, no database.

Acceptance criteria:

- ~~AC1. Given the repo, when `npm ci && npm run build` runs at the root, then it exits 0 and emits `services/gateway/dist/server.js`.~~ Superseded by AC11 (package manager changed to pnpm, § 6).
- AC2. Given the gateway running, when `GET /health/live` is called, then it answers 200 `{"status":"ok"}`.
- AC3. Given the gateway running, when `GET /health/ready` is called, then it answers 200 with the list of configured upstreams.
- AC4. Given `GATEWAY_UPSTREAMS=auth=<url>`, when `GET /api/auth/<path>` is called, then the request reaches the upstream at `<url>/<path>` and its response is returned unchanged.
- AC5. Given an unknown route, when it is called, then the gateway answers 404 with a JSON error body and no stack trace.
- AC6. Given any request, when it is answered, then the response carries an `x-request-id` header (the caller's value if sent, a generated UUID otherwise), and the same id is forwarded upstream.
- AC7. Given an invalid env (e.g. `PORT=abc`, malformed `GATEWAY_UPSTREAMS`), when the process starts, then it exits non-zero with a message naming the bad variable.
- AC8. Given SIGTERM, when the gateway is running, then it stops accepting connections, closes and exits 0.
- AC9. Given more than `RATE_LIMIT_MAX` requests per window from one client, when the next arrives, then it answers 429.
- AC11. Given the repo, when `pnpm install --frozen-lockfile && pnpm build` runs at the root, then both exit 0 and `services/gateway/dist/server.js` exists.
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

## 6. Implementation

Changed (all new): root `package.json` (private, scripts only, `packageManager: pnpm@12.29.0`),
`pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, `docker-compose.yml`, `.env.example`,
`packages/.gitkeep`; `services/gateway/{package.json,tsconfig*.json,Dockerfile,README.md}`,
`src/{config,app,server}.ts`, `src/routes/health.ts`, `src/plugins/{proxy,errors}.ts`,
`test/{config,app}.test.ts`.

Deviations from the plan:
- npm workspaces → **pnpm workspace** (one root lockfile, `pnpm deploy --prod` per service image).
  Reason: the Architect asked for independent `package.json` per module (2026-12-18, project chat);
  pnpm was recommended there, and its strict resolution blocks phantom dependencies between services.
  Revisable: pending the Architect's confirmation of pnpm.
- `allowBuilds: { esbuild: false }`: pnpm 12 fails install on unapproved build scripts; esbuild's
  postinstall is only a binary check, tsx runs without it (tests pass).
- Found while testing, fixed: (a) with `requestIdHeader` set, Fastify trusts the header verbatim and
  skips `genReqId` → set `requestIdHeader: false` so the caller id is validated; (b) the 404 handler
  is not rate limited by default → `preHandler: app.rateLimit()`; (c) `@fastify/reply-from` maps
  ECONNREFUSED to 500 → custom `onError` returns 502/503/504.
- TypeScript pinned to 5.9 (TS 7 is the native-compiler line; not adopted in a skeleton).

Build/test gate: `pnpm install --frozen-lockfile && pnpm build && pnpm typecheck && pnpm test` →
exit 0, 23/23 tests pass.

## 7. Review

Outcome: **PASS WITH FINDINGS** (self-review, same session — `AI-OS/REVIEW/VERIFICATION.md` § 5).
Dimensions 1–11 reviewed; 6 (data) not applicable (no state).

- MINOR — `src/plugins/errors.ts` `setErrorHandler`: 4xx `error` field is `err.name` (e.g. `FastifyError`), not the HTTP status text. Consequence: inconsistent error contract for clients. Suggestion: map status → text. Owner: next gateway task.
- MINOR — `src/plugins/proxy.ts`: no explicit upstream timeout; undici defaults apply. Consequence: a hung service holds gateway sockets for the default timeout. Suggestion: `GATEWAY_UPSTREAM_TIMEOUT_MS`. Owner: next gateway task.
- MINOR — `docker-compose.yml`: no memory/CPU limits. Consequence: a leak can starve the host. Owner: when infra services join compose.
- NOTE — rate-limit store is in-memory: correct for one replica only (documented in README and `app.ts`). Redis store needed before scaling out.
- NOTE — proxy forwards all client headers. Once auth exists, the gateway must strip identity headers (`x-user-id`, etc.) before setting its own.
- NOTE — `node:22-alpine` (maintenance LTS). Corepack is not bundled from Node 25 on: moving to a newer base needs `npm i -g pnpm` instead of `corepack enable`.

## 8. Verification

```text
RED   [AC2..AC9,AC11] n/a — greenfield: no prior behaviour exists on base 2f36d64.
PASS  [AC11] [E1] cmd: pnpm install --frozen-lockfile && pnpm build && ls services/gateway/dist/server.js
      evidence: exit 0, file present
PASS  [AC2] [E1] cmd: curl localhost:3910/health/live
      evidence: 200 {"status":"ok"}
PASS  [AC3] [E1] cmd: curl localhost:3910/health/ready (GATEWAY_UPSTREAMS=echo=…)
      evidence: 200 {"status":"ok","upstreams":["echo"]}
PASS  [AC4] [E1] cmd: curl -H 'x-request-id: abc-1' 'localhost:3910/api/echo/users/7?q=1' (real node http upstream)
      evidence: 200 {"path":"/users/7?q=1","rid":"abc-1"} — prefix stripped, query kept
PASS  [AC5] [E1] cmd: curl localhost:3910/nope
      evidence: 404 {"statusCode":404,"error":"Not Found","message":"Route GET /nope not found","requestId":…}, no stack
PASS  [AC6] [E1] same call as AC4 — response header x-request-id: abc-1, upstream saw abc-1; test suite covers generated UUID and unsafe-id replacement
PASS  [AC7] [E1] cmd: PORT=abc node dist/server.js ; GATEWAY_UPSTREAMS=x node dist/server.js
      evidence: "Invalid env PORT: "abc" is not an integer" exit 1; "Invalid env GATEWAY_UPSTREAMS: "x" is not name=url" exit 1
PASS  [AC8] [E1] cmd: kill -TERM <gateway pid>; wait
      evidence: log "shutting down" signal SIGTERM, exit 0 (also in container: docker stop → ExitCode 0)
PASS  [AC9] [E1] cmd: RATE_LIMIT_MAX=5, 6× curl /api/echo/x after 2 counted calls
      evidence: 200 200 200 429 429 429; /health/* exempt (test)
PASS  [AC10] [E1] cmd: docker build --network host --build-context sandboxca=~/.ccr -f <verify copy> . ; docker run …
      evidence: image builds; `id -un` = node; no typescript/tsx/@types/esbuild in node_modules; no *.ts outside node_modules;
      container healthcheck "healthy"; dead upstream → 502 JSON; PORT=abc → exit 1.
      Caveat: the verify copy adds 2 lines to the build stage only (sandbox TLS-intercepting proxy CA); runtime stage identical.
PASS  [—] [E2] cmd: pnpm test → 23/23; pnpm typecheck → exit 0; docker compose config -q → exit 0
```

Not verified: `docker compose up` end to end (compose file only validated); the unmodified Dockerfile
on a machine without TLS interception; behaviour under load; Windows host (Architect's machine).
Regression: none possible (no prior code). Residual risk: pnpm 12 / corepack download inside
`docker build` on the Architect's network; would show as a failing `pnpm install` step.

## 9. Open / for the Architect

- 2026-12-18: the plan (§ 1–5) was implemented before the Architect approved it (L-20261218-02).
  The implementation sits on PR #3, converted to draft; nothing is merged. §§ 6–8 describe that
  implementation and stay valid if the plan is approved unchanged. Decision needed: approve the plan
  as is (incl. the pnpm deviation in § 6), approve with changes, or drop the implementation.
