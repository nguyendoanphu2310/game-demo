import { randomUUID } from 'node:crypto';
import Fastify, { LogController, type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { GatewayConfig } from './config.js';
import { registerErrorHandlers } from './plugins/errors.js';
import { proxyPlugin } from './plugins/proxy.js';
import { healthRoutes } from './routes/health.js';

const REQUEST_ID_HEADER = 'x-request-id';
const MAX_REQUEST_ID_LENGTH = 128;

/**
 * Builds the gateway without listening, so tests can drive it with `app.inject()`.
 * Order matters: edge plugins (helmet, cors, rate limit) before routes.
 */
export async function buildApp(config: GatewayConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: config.logLevel },
    bodyLimit: config.bodyLimitBytes,
    trustProxy: config.trustProxy,
    // false: Fastify would otherwise trust the header verbatim and skip genReqId.
    requestIdHeader: false,
    logController: new LogController({ requestIdLogLabel: 'requestId' }),
    // A caller-supplied id is kept only if it is short and safe; otherwise a fresh UUID.
    genReqId: (req) => {
      const incoming = req.headers[REQUEST_ID_HEADER];
      return typeof incoming === 'string' &&
        incoming.length <= MAX_REQUEST_ID_LENGTH &&
        /^[\w.:-]+$/.test(incoming)
        ? incoming
        : randomUUID();
    },
  });

  app.addHook('onRequest', async (request, reply) => {
    void reply.header(REQUEST_ID_HEADER, request.id);
  });

  await app.register(helmet, { global: true });
  await app.register(cors, {
    origin: config.corsOrigins.length > 0 ? [...config.corsOrigins] : false,
    credentials: true,
  });
  await app.register(rateLimit, {
    global: true,
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.windowMs,
    // In-memory store: correct for one replica only. Switch to the Redis store
    // (`redis` option) before running more than one gateway instance.
  });

  // After rate-limit: the 404 handler needs app.rateLimit() so URL guessing is throttled too.
  registerErrorHandlers(app);

  await app.register(healthRoutes, { upstreams: config.upstreams });
  await app.register(proxyPlugin, { upstreams: config.upstreams });

  return app;
}
