# syntax=docker/dockerfile:1
# Build from the repository root so the workspace lockfile and shared packages are in context:
#   docker build -f services/gateway/Dockerfile -t game-demo/gateway .

ARG NODE_IMAGE=node:22-alpine

FROM ${NODE_IMAGE} AS base
# pnpm version comes from "packageManager" in the root package.json.
RUN corepack enable
WORKDIR /repo

# ---- build: workspace install for this service only, compile, then prune to prod ----
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY services/gateway/package.json services/gateway/
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @game-demo/gateway...
COPY services/gateway/ services/gateway/
RUN pnpm --filter @game-demo/gateway build \
 && pnpm --filter @game-demo/gateway deploy --prod /out

# ---- runtime: compiled JS + production deps only, non-root ----
FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health/live').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# node as PID 1 receives SIGTERM directly (no package-manager wrapper), so graceful shutdown runs.
CMD ["node", "dist/server.js"]
