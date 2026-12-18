import type { FastifyInstance, FastifyError } from 'fastify';

/**
 * Every error leaves the gateway as { statusCode, error, message, requestId }.
 * 5xx messages are replaced by a generic one: internals and stack traces stay in the log.
 * Requires @fastify/rate-limit to be registered first (the 404 handler is rate limited).
 */
export function registerErrorHandlers(app: FastifyInstance): void {
  app.setNotFoundHandler({ preHandler: app.rateLimit() }, (request, reply) => {
    void reply.code(404).send({
      statusCode: 404,
      error: 'Not Found',
      message: `Route ${request.method} ${request.url.split('?')[0]} not found`,
      requestId: request.id,
    });
  });

  app.setErrorHandler((err: FastifyError, request, reply) => {
    const statusCode = err.statusCode !== undefined && err.statusCode >= 400 ? err.statusCode : 500;
    if (statusCode >= 500) {
      request.log.error({ err }, 'request failed');
    } else {
      request.log.info({ err: { message: err.message, code: err.code } }, 'request rejected');
    }
    void reply.code(statusCode).send({
      statusCode,
      error: statusCode >= 500 ? 'Internal Server Error' : (err.name ?? 'Error'),
      message: statusCode >= 500 ? 'Internal server error' : err.message,
      requestId: request.id,
    });
  });
}
