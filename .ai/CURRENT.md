# CURRENT — latest state

> Answers: what is in flight right now, and what is left on it? Latest state only, never a log.
> Written by: `create-task` (when a task is created), `implement` / `verify-change` (when a task's
> status changes to done or blocked); `bootstrap-project` wrote the first version.
> Written when: on those task-state transitions, in the same commit.
> Routed from: `.ai/CONTEXT.md` § 0 (Spec-only and Implementation).

**As of 2026-12-18 (local working tree, uncommitted):** pnpm workspace `src/*` (`pnpm-workspace.yaml`,
one root `pnpm-lock.yaml`). `src/shared` (`@game/shared`) holds the MySQL (mysql2), Redis (ioredis) and
RabbitMQ (rabbitmq-client) connectors. `src/app_gateway` is a Fastify skeleton; `game_server`,
`match_maker`, `support_worker`, `game` are placeholders.

In flight: task 2026121802 (shared connectors) — IMPLEMENTED, awaiting a run on the device and review.

Next step: the Architect answers the unknowns in `.ai/CONTEXT.md` § 3 (verification gate, scope).
