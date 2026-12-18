import type { FastifyPluginAsync } from 'fastify';
import httpProxy from '@fastify/http-proxy';
import type { Upstream } from '../config.js';

/**
 * Transport failures talking to an upstream are the upstream's fault, not the gateway's:
 * they map to 502/503/504, never 500. @fastify/reply-from maps ECONNREFUSED (service down)
 * to 500 by default, which would hide an outage behind a "gateway bug" status.
 */
function upstreamErrorStatus(error: Error & { statusCode?: number }): 502 | 503 | 504 {
  if (error.statusCode === 503) return 503;
  if (error.statusCode === 504) return 504;
  return 502;
}

const STATUS_TEXT = { 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' };

/**
 * One reverse-proxy mount per upstream: /api/<name>/* -> <url>/*.
 * The request id is forwarded so one call can be traced across services.
 */
export const proxyPlugin: FastifyPluginAsync<{ upstreams: readonly Upstream[] }> = async (
  app,
  opts,
) => {
  for (const upstream of opts.upstreams) {
    await app.register(httpProxy, {
      upstream: upstream.url,
      prefix: `/api/${upstream.name}`,
      rewritePrefix: '',
      http2: false,
      replyOptions: {
        rewriteRequestHeaders: (request, headers) => ({ ...headers, 'x-request-id': request.id }),
        onError: (reply, { error }) => {
          const statusCode = upstreamErrorStatus(error);
          // reply-from already logged the transport error (warn) with the request id.
          void reply.code(statusCode).send({
            statusCode,
            error: STATUS_TEXT[statusCode],
            message: `Upstream "${upstream.name}" is unavailable`,
            requestId: reply.request.id,
          });
        },
      },
    });
    app.log.info({ upstream: upstream.name, url: upstream.url }, 'upstream mounted');
  }
};
