# 2026121802 — Shared data connectors (MySQL, Redis, RabbitMQ)

- **Mã task:** 2026121802
- **Status:** IMPLEMENTED — gate green in the cloud sandbox; not yet run on the device; no separate review session yet
- **Risk:** MEDIUM — driver: blast radius (every service — gateway, game_server, match_maker, support_worker — will import these). Reversible (new code, no data, no schema). No money, identity, auth or personal data. Credentials pass through config, so R-13 applies.
- **Class:** SOFT (library choice and package shape; revisable until a second service depends on them)
- **AI-OS:** 1.4.0

## 1. Requirement

Implement the three empty files in `src/shared/infra/dataConnector/` so any backend service can open,
health-check and cleanly close a MySQL (`mysql2`, no ORM), Redis and RabbitMQ connection, and make
`src/shared` a pnpm workspace package that services can depend on.

Design rules (from the earlier shared-folder advice, accepted as the direction): each connector is a
factory that takes a typed config object and returns a handle with `close()`; no `process.env` reads
and no import-time singletons inside `shared`; built for graceful shutdown.

Acceptance criteria:

- AC1. Given the repo root, when `pnpm install` runs, then `@game/shared` is a workspace member and its dependencies install into the one root lockfile.
- AC2. Given `src/shared`, when `pnpm --filter @game/shared build` runs, then it exits 0 and emits JS + `.d.ts` under `src/shared/dist/`.
- AC3. Given a reachable MySQL, when `createMySql(cfg)` is awaited, then it resolves to a handle whose `ping()` succeeds (`SELECT 1` through the pool), and after `close()` the pool is ended (a new `pool.query` rejects).
- AC4. Given an unreachable MySQL, when `createMySql(cfg)` is awaited, then it rejects with an error that names host:port and database and does **not** contain the password.
- AC5. Given a reachable Redis, when `createRedis(cfg)` is awaited, then `ping()` returns and `close()` ends the connection (`client.status === 'end'`).
- AC6. Given an unreachable Redis, when `createRedis(cfg)` is awaited, then it rejects within `connectTimeoutMs` instead of retrying forever.
- AC7. Given a reachable RabbitMQ, when a message is published with publisher confirms to a queue and a consumer created from the same handle is listening, then the consumer receives it and acks it.
- AC8. Given a consumer handler that throws, when it processes a message, then the message is nacked without requeue (dead-letter if the queue declares one), not redelivered in a hot loop.
- AC9. Given open handles, when `close()` is called on each, then the Node process exits by itself (no open sockets/timers left).
- AC10. Given the source of `src/shared/infra`, when searched, then it contains no `process.env` read and no module-level connection instance.

## 2. Context read

- Structure gate (`project-structure.md` § 3): passed, no path missing. AI-OS 1.4.0.
- Local folder `E:\Study\GameDemo` on `main` @ 2f36d64, dirty: `.gitignore` modified, untracked `package.json`, `.env.example` (empty), `src/`, `docs/00_Sources/`.
- `CLAUDE.md`; `.ai/CONTEXT.md` § 0–3; `.ai/CURRENT.md` ("no code yet" — stale vs local `src/`); `.ai/INVARIANTS.md` ("None ratified yet"); `.ai/DECISIONS.md` ("None locked yet"); `.ai/BOUNDARIES.md` ("No modules yet"); `AI-OS/README.md` § 3; `AI-OS/CORE/RULES.md`; `AI-OS/CORE/DECISION_POLICY.md` § 4–7; `AI-OS/ENGINEERING/CODING_STYLE.md` § 2.1–5.
- Routing rows matched (`.ai/CONTEXT.md` § 2): "Any plan"; "Crosses a module boundary" (shared package consumed by every service).
- `src/shared/infra/dataConnector/{mysqlConnector,redisConnector,rabbitConnector}.ts`: all three empty (0 bytes).
- `src/shared/package.json`: name `@game/shared`, no `type`, no `exports`, `main: index.js` (does not exist), no deps.
- Root `package.json`: `"workspaces": ["src/*"]` (npm/yarn key — pnpm ignores it), `packageManager: pnpm@10.33.0`, `type: module`. No `pnpm-workspace.yaml`, no `tsconfig*.json` anywhere.
- `src/app_gateway/package.json`: depends on `@game/shared: "*"`, own `pnpm-lock.yaml` (standalone install; `node_modules` holds only `fastify`, no `@game/shared`). `src/app_gateway/main.ts` imports `./routes/auth.ts` with the `.ts` extension → it runs on Node's native type stripping (Node 24.23.0 on the device).
- `src/app_gateway/infra/{broker,cache,data}`: empty folders. `src/app_gateway/routes/auth.ts`: commented `init({db, cache})` stub — the intended injection point.
- Work in flight: `origin/claude/project-thread-fswmnl` (PR #3, open) holds task `2026121801` + `TODO.md` with a different layout (`services/*` + `packages/*`); it does not touch `src/shared`. ID `2026121801` taken there, so this task is `2026121802`.
- Existing logic to reuse: none (searched `src/` for connection / createPool / Redis / amqp: no hits).
- Library versions observed on registry.npmjs.org (2026-12-18): mysql2 3.27.0 (own typings), ioredis 6.2.0, rabbitmq-client 5.2.0 (0 deps, own types), amqplib 2.4.4, typescript 7.1.2.

## 3. Known / Inferred / Unknown

- KNOWN: pnpm; MySQL via `mysql2` directly, **no TypeORM in this demo** (Architect, 2026-12-18); Redis; RabbitMQ (`rabbitmq-client`, Q1); TypeScript; Docker deployment (Architect). Node 24.23.0 locally.
- INFERRED: the Architect keeps the local `src/*` layout for now (request is for `src/shared`; PR #3 layout question still open). Basis: the request names "share folder".
- INFERRED: services run `.ts` directly with native type stripping (basis: `main.ts` imports `.ts`). Node does not strip types for files under `node_modules`; pnpm links workspace packages via symlink and Node resolves the real path, which *may* make source imports work — unverified, so the plan builds `shared` to `dist` instead.
- UNKNOWN: verification gate (U-2). Whether Docker is available on the device for local MySQL/Redis/RabbitMQ (integration tests will run in the cloud sandbox regardless).
- ~~UNKNOWN: TypeORM entities use decorators~~ — moot: the Architect dropped TypeORM (2026-12-18).

## 4. Impact

- New/changed: `pnpm-workspace.yaml` (new), root `package.json` (`workspaces` key removed), `src/shared/package.json`, `src/shared/tsconfig.json` (new), the 3 connector files, `src/shared/infra/dataConnector/types.ts` (new), `src/shared/test/*.int.test.ts` (new), root `pnpm-lock.yaml` (new), `TODO.md` (new), this task file.
- Adding `pnpm-workspace.yaml` makes `src/app_gateway` a workspace member: its standalone `pnpm-lock.yaml` becomes ignored/stale (see § 6 Q2). Gateway code itself is not touched.
- No persisted state, no schema or migration, no queues declared outside tests.

## 5. Plan

1. `pnpm-workspace.yaml` at root: `packages: ['src/*']` (pnpm only reads workspace members from this file, https://pnpm.io/workspaces). Remove the dead `workspaces` key from root `package.json` so there is one source of truth (proposed; needs approval with the plan).
2. `src/shared/package.json`: keep name `@game/shared`; `type: module`; `exports` subpaths → `./infra/mysql`, `./infra/redis`, `./infra/rabbit` pointing at `dist/**.js` + `types`; scripts `build` (`tsc -p .`), `typecheck`, `test:int` (`node --test` on built tests); deps `mysql2 ^3.27.0`, `ioredis ^6.2.0`, `rabbitmq-client ^5.2.0`; devDeps `typescript`, `@types/node`.
3. `src/shared/tsconfig.json`: strict, `module/moduleResolution: nodenext`, `verbatimModuleSyntax`, `erasableSyntaxOnly` (stays compatible with type stripping), `declaration`, `outDir: dist`. Existing file paths are kept.
4. `types.ts`: `Closeable { close(): Promise<void> }`, `HealthCheckable { ping(): Promise<void> }`, config types `MySqlConfig`, `RedisConfig`, `RabbitConfig`.
5. `mysqlConnector.ts` — `createMySql(cfg)`: `mysql2/promise` `createPool` with `connectionLimit`, `queueLimit`, `connectTimeout`, `waitForConnections: true`, `namedPlaceholders`, `timezone: 'Z'`, `supportBigNumbers`/`bigNumberStrings` (no silent precision loss on BIGINT ids). Startup check: one `SELECT 1` awaited, fail-fast with a sanitized error (no password). Returns `{ pool, ping, close }`; `close()` = `pool.end()`, idempotent. Queries stay parameterized (`execute` with placeholders); no query builder in `shared`.
6. `redisConnector.ts` — `createRedis(cfg)`: ioredis with `lazyConnect`, explicit `connect()` awaited under `connectTimeoutMs`, `maxRetriesPerRequest` bounded, `retryStrategy` capped backoff after the first successful connect, `keyPrefix` optional. Returns `{ client, ping, close }`; `close()` = `quit()` with timeout → `disconnect()`. Pub/sub needs its own connection: the caller calls the factory twice (documented in JSDoc, no hidden duplicate).
7. `rabbitConnector.ts` — `createRabbit(cfg)` on `rabbitmq-client` (auto-reconnect, publisher confirms, consumer prefetch/concurrency built in). Returns `{ connection, createPublisher(opts), createConsumer(opts, handler), ping, close }`. Handle tracks every publisher/consumer it created; `close()` closes consumers → publishers → connection. Handler errors → nack without requeue (AC8).
8. Integration tests (`node:test`, no framework): one file per connector, config from the test's own env (tests are not `shared` runtime code), covering AC3–AC9. `test:int` fails loudly when the env is missing — no silent skip.
9. `TODO.md` entry; `.ai/CURRENT.md` updated at implement time (it is stale: says "no code yet").

Reuse: nothing to reuse (searched, § 2). New code.

Alternatives:
- RabbitMQ on `amqplib` 2.x: more control and more to learn, but reconnect, channel recovery and confirm handling must be hand-written (~150+ lines, easy to get wrong). Rejected as default; switch if anh wants to learn the protocol layer (§ 6 Q1).
- Redis on `redis` (node-redis) 6.x: fine too; ioredis chosen for its mature Cluster/Sentinel API and pipeline ergonomics.
- Export `.ts` source from `shared` (no build): fewer steps in dev, but depends on the unverified symlink behaviour (§ 3) and breaks once services ship in Docker via `pnpm deploy`. Rejected.
- Split into `@game-demo/contracts` + `@game-demo/infra` now: deferred — only infra exists today; split when the first contract type appears.

Verification: `pnpm install`, `pnpm --filter @game/shared build` (AC1, AC2, AC10 by grep), then `test:int` against real `mysql:8.4`, `redis:7`, `rabbitmq:4` containers in the cloud sandbox (AC3–AC9). Not verified on the device unless anh runs it there.

## 6. Open / for the Architect

- Q1. RabbitMQ library: **answered 2026-12-18 by the Architect: `rabbitmq-client`.**
- Q2. `src/app_gateway/pnpm-lock.yaml`: **answered 2026-12-18 by the Architect: remove it in this task** (deleted during implement, after plan approval).
- Q3. **Answered 2026-12-18 by the Architect: the gateway will use MySQL, Redis and RabbitMQ.** Reading taken: this task keeps to the shared connectors, and their API must fit the gateway (handles injectable into Fastify, `close()` callable from an `onClose` hook). The gateway wiring itself belongs to the gateway task 2026121803 unless the Architect moves it here.
- ~~Q4. TypeORM decorators under type stripping~~ — moot: no TypeORM (Architect, 2026-12-18).
- Task file and `TODO.md` written in the working tree, not committed: `main` there has uncommitted work of yours, and committing from this thread would mix it in.

## 7. Implementation

Changed (device `E:\Study\GameDemo`, uncommitted):
- `pnpm-workspace.yaml` — new, `packages: ['src/*']` (created earlier at the Architect's request).
- `package.json` (root) — removed the `workspaces` key (pnpm ignores it).
- `pnpm-lock.yaml` (root) — new, single lock for the workspace (generated with pnpm 10.33.0).
- `src/app_gateway/pnpm-lock.yaml` — deleted (Q2).
- `src/app_gateway/package.json` — `"@game/shared": "*"` → `"workspace:*"`. **Deviation**: config only, no gateway code. Without it `pnpm install` fails with "@game/shared is not in the npm registry" (observed), so AC1 cannot pass.
- `src/shared/package.json` — `type: module`, subpath `exports` to `dist`, scripts `build`/`typecheck`/`test:int`, deps mysql2 ^3.27.0, ioredis ^6.2.0, rabbitmq-client ^5.2.0; dev typescript ^7.1.2, @types/node ^24.
- `src/shared/tsconfig.json` — new. Adds `rewriteRelativeImportExtensions` so sources import `./x.ts` (same style as the gateway, runnable under type stripping) and emit `./x.js`.
- `src/shared/infra/dataConnector/types.ts` — `Connector` (ping/close), `ConnectorError` (endpoint, no credentials, keeps `cause`), `runOnce`, default stderr error sink. **Deviation**: config types live next to each factory instead of in `types.ts` (closer to their use).
- `mysqlConnector.ts`, `redisConnector.ts`, `rabbitConnector.ts` — as planned.
- `src/shared/test/*.int.test.ts` (5 files), `src/shared/README.md` — tests and usage.
- `.env.example` — connector keys (MySQL, Redis, RabbitMQ, TEST_*) with empty passwords, added at the Architect's request.

Defects found by the tests and fixed before handoff:
- MySQL 8.4 + mysql2 3.27 refuse `caching_sha2_password` without TLS (`PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`). Added `allowPublicKeyRetrieval` (default false; tests set true for the local container).
- rabbitmq-client rejects an explicit `heartbeat: undefined`; optional options are now only passed when set.
- Redis `quit()` resolves before the socket is closed; `close()` now waits for `end`.
- RabbitMQ: calling `close()` after a failed `onConnect` never settles → `createRabbit` hung on an unreachable broker. Replaced with `unsafeDestroy()`.
- RabbitMQ 4 refuses transient non-exclusive queues (`transient_nonexcl_queues` deprecated): tests declare shared queues durable; noted in README.

Build/test gate (no project gate declared, U-2), run in the cloud sandbox, Node 22.23.5, pnpm 10.33.0, containers mysql:8.4, redis:7-alpine, rabbitmq:4-management-alpine:
- `pnpm install` then `pnpm install --frozen-lockfile` at root → both `Done`.
- `pnpm --filter @game/shared build` → exit 0, `dist/infra/dataConnector/*.js` + `.d.ts`.
- `pnpm --filter @game/shared test:int` → `tests 10, pass 10, fail 0`.

## 8. Verification

- PASS [AC1] [E1] cmd: `pnpm install --frozen-lockfile` (root) — gateway's `node_modules/@game/shared` is a symlink to `src/shared`; with the original `"*"` spec the install fails.
- PASS [AC2] [E1] cmd: `pnpm --filter @game/shared build` — exit 0; `import('@game/shared/infra/{mysql,redis,rabbit}')` from `src/app_gateway` exports `createMySql`, `createRedis`, `createRabbit`.
- PASS [AC3] [E2] cmd: `test:int` mysql — ping, named-parameter `execute` (injection string returned as data), BIGINT as string, pool rejects after `close()`.
- PASS [AC4] [E2] cmd: `test:int` mysql — closed port and wrong password both throw `ConnectorError` naming `host:port/db`, password absent from message and own properties.
- PASS [AC5] [E2] cmd: `test:int` redis — ping, keyPrefix applied, `status === 'end'` after close (this check was RED before the `end` fix).
- PASS [AC6] [E2] cmd: `test:int` redis — closed port rejects in < 3 s with `connectTimeoutMs: 1000`.
- PASS [AC7] [E2] cmd: `test:int` rabbit — confirmed publish consumed; unreachable broker rejects in < 3 s without the password (RED before the `unsafeDestroy` fix: hung).
- PASS [AC8] [E2] cmd: `test:int` rabbit — throwing handler called once, message lands in the DLQ.
- PASS [AC9] [E2] cmd: `test:int` exit — child process with all three connectors exits 0 by itself after `close()`.
- PASS [AC10] [E1] cmd: `grep -rn process.env src/shared/infra` → only a doc comment; no module-level connection.
- RED for AC3–AC10 on the base commit: n/a (connector files were empty), so tests that never failed cap at E3 except the two noted RED→GREEN above.

Not verified:
- Nothing ran on the device (Windows, Node 24.23): its shell has no network to fetch pnpm. Anh needs `pnpm install` at the root, then build and `test:int`.
- No review by a separate session yet.
- Reconnect behaviour after a broker/Redis restart mid-run is not tested.

