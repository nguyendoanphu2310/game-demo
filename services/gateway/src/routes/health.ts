import type { FastifyPluginAsync } from 'fastify';
import type { Upstream } from '../config.js';

/**
 * Liveness: the process answers. Readiness: the gateway is configured to serve traffic.
 * Readiness does not probe upstreams: one slow service must not take the whole gateway out
 * of rotation. Per-upstream health belongs to each service's own probe.
 */
export const healthRoutes: FastifyPluginAsync<{ upstreams: readonly Upstream[] }> = async (
  app,
  opts,
) => {
  const upstreamNames = opts.upstreams.map((u) => u.name);
  const noRateLimit = { config: { rateLimit: false } } as const;

  app.get('/health/live', noRateLimit, async () => ({ status: 'ok' }));

  app.get('/health/ready', noRateLimit, async () => ({
    status: 'ok',
    upstreams: upstreamNames,
  }));
};
