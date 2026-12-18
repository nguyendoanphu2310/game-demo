# CURRENT — latest state

> Answers: what is in flight right now, and what is left on it? Latest state only, never a log.
> Written by: `create-task` (when a task is created), `implement` / `verify-change` (when a task's
> status changes to done or blocked); `bootstrap-project` wrote the first version.
> Written when: on those task-state transitions, in the same commit.
> Routed from: `.ai/CONTEXT.md` § 0 (Spec-only and Implementation).

**As of 2026-12-18:** first code: the API Gateway skeleton (`services/gateway`, Fastify 5 + TS) in a
pnpm workspace (`services/*`, `packages/*`), one Dockerfile per deployable service, root
`docker-compose.yml` (gateway only). Task 2026121801 — PLANNED, awaiting the Architect's plan approval; an implementation done ahead of approval sits on draft PR #3.
Proposed verification gate (U-2, not yet confirmed): `pnpm install --frozen-lockfile && pnpm build && pnpm typecheck && pnpm test`.

Next step: Architect reviews the PR and confirms pnpm + the layout; then the first backend service
(auth?) and its infra (MySQL/Redis) join compose.
