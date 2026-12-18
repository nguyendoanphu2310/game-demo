# gateway

Single HTTP entry point of the system (Fastify 5, TypeScript). Routes `/api/<service>/*` to the
backend service registered under `<service>`; no business logic lives here.

## Run

```sh
pnpm install                                 # from the repo root (pnpm via corepack)
pnpm --filter @game-demo/gateway dev         # tsx watch
pnpm --filter @game-demo/gateway test
docker compose up --build gateway            # from the repo root
```

## Endpoints

| Path | Purpose |
|---|---|
| `GET /health/live` | Liveness: the process answers. Not rate limited. |
| `GET /health/ready` | Readiness: lists configured upstreams. Does not probe them. |
| `/api/<name>/*` | Proxied to the upstream `<name>`, prefix stripped, `x-request-id` forwarded. Upstream down → 502, timeout → 504. |

## Environment

| Variable | Default | Notes |
|---|---|---|
| `HOST` | `0.0.0.0` | |
| `PORT` | `3000` | |
| `LOG_LEVEL` | `info` | pino level, or `silent` |
| `GATEWAY_UPSTREAMS` | empty | `name=url,name=url`; name `^[a-z][a-z0-9-]{0,31}$` |
| `CORS_ORIGINS` | empty | comma list; empty disables CORS |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `300` / `60000` | per client IP, in-memory |
| `BODY_LIMIT_BYTES` | `1048576` | |
| `TRUST_PROXY` | `false` | `true` behind a load balancer, so the client IP is real |

An invalid value stops the process at startup with the variable's name.

## Known limits of this skeleton

- Rate limit store is in-memory: correct for **one** replica. Use the Redis store before scaling out.
- No authentication yet: the gateway forwards everything. JWT verification belongs here once the
  auth service exists.
- WebSocket upgrade passthrough is not enabled yet (`@fastify/http-proxy` `websocket: true`).
