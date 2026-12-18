---
title: Three Fastify gateway defaults that are wrong for an API gateway
date: 2026-12-18
project: game-demo
tags: [fastify, api-gateway, docker, pnpm, monorepo]
status: draft
links:
  task: docs/tasks/2026121801-api-gateway-skeleton.md
  pr: none
  lesson: none
---

## Context
game-demo is a practice system for a small game backend: several Node.js/TypeScript services behind
one HTTP entry point, deployed with Docker. The first piece built was the API Gateway skeleton on
Fastify 5: config validation, health probes, `/api/<service>/*` reverse proxy, request-id tracing,
helmet, CORS, rate limiting and graceful shutdown.

## Problem
Three behaviours surfaced while testing the skeleton, each a library default that looked fine until
exercised:

1. A caller-supplied `x-request-id` of `bad id <script>` was accepted verbatim, although the
   `genReqId` function was written to reject it.
2. With `RATE_LIMIT_MAX=2`, three requests to an unknown route answered `404 404 404` instead of
   `404 404 429`.
3. With an upstream service stopped, the gateway answered `500 Internal Server Error`.

## Root cause
1. When `requestIdHeader` is set, Fastify uses the header value directly and calls `genReqId` only
   when the header is absent. Observed in a failing test (`replaces an unsafe caller request id`).
2. `@fastify/rate-limit` with `global: true` does not cover the not-found handler; its README
   documents `setNotFoundHandler({ preHandler: app.rateLimit() })` for this case.
3. `@fastify/reply-from` (under `@fastify/http-proxy`) maps `ECONNREFUSED` to its generic
   `InternalServerError` (500); only `ENOTFOUND` becomes 503 and timeouts 504
   (`@fastify/reply-from/index.js`, request error branch, v12.9.2).

## What we did
1. `requestIdHeader: false`, and `genReqId` reads the header itself: kept when ≤128 chars of
   `[\w.:-]`, otherwise a fresh UUID. The id is returned in the response and forwarded upstream.
2. The 404 handler runs `app.rateLimit()` as a preHandler, so URL guessing is throttled.
3. A `replyOptions.onError` on each proxy mount: transport failures become 502 (503/504 kept), with
   a JSON body naming the upstream and no internal address. A 500 now means a gateway bug only.

Layout decision: a pnpm workspace (`services/*`, `packages/*`), one `package.json` per service, one
root lockfile, and one multi-stage Dockerfile per deployable service built from the repo root.
The image stage uses `pnpm deploy --prod`, so each image carries only that service's production
dependencies (node_modules 20.4 MB, measured with `du -sh` in the container). Chosen over npm
workspaces because pnpm's strict resolution stops one service from silently importing another's
dependency.

Before → after: 23 tests, all passing after the three fixes (`pnpm test`); not measured for load.

## Dead ends
None.

## Lessons
- Test the gateway's negative paths against a real upstream that is down, not only a healthy one:
  the status code a client sees during an outage is decided by a library default.
- A "global" rate limit in Fastify is global to routes, not to 404s. Check the not-found path
  explicitly.
- In Fastify 5, `requestIdHeader` and `genReqId` are alternatives, not a pipeline.
