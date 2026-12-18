import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Fastify, { type FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

/** A real upstream on an ephemeral port: proves the proxy path end to end, not a mock. */
async function startUpstream(): Promise<{ app: FastifyInstance; url: string }> {
  const app = Fastify();
  app.get('/users/:id', async (req) => ({
    id: (req.params as { id: string }).id,
    query: req.query,
    requestId: req.headers['x-request-id'] ?? null,
  }));
  app.get('/boom', async () => {
    throw new Error('upstream exploded');
  });
  const address = await app.listen({ host: '127.0.0.1', port: 0 });
  return { app, url: address };
}

describe('gateway', () => {
  let upstream: { app: FastifyInstance; url: string };
  let gateway: FastifyInstance;

  before(async () => {
    upstream = await startUpstream();
    gateway = await buildApp(
      loadConfig({
        LOG_LEVEL: 'silent',
        GATEWAY_UPSTREAMS: `users=${upstream.url}`,
        RATE_LIMIT_MAX: '1000',
      }),
    );
  });

  after(async () => {
    await gateway.close();
    await upstream.app.close();
  });

  it('GET /health/live -> 200 ok', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/health/live' });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { status: 'ok' });
  });

  it('GET /health/ready lists upstreams', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/health/ready' });
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { status: 'ok', upstreams: ['users'] });
  });

  it('proxies /api/<name>/* to the upstream with path and query', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/api/users/users/42?x=1' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.id, '42');
    assert.deepEqual(body.query, { x: '1' });
  });

  it('forwards the generated request id upstream and returns it', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/api/users/users/1' });
    const id = res.headers['x-request-id'];
    assert.match(String(id), /^[0-9a-f-]{36}$/);
    assert.equal(res.json().requestId, id);
  });

  it('keeps a valid caller request id', async () => {
    const res = await gateway.inject({
      method: 'GET',
      url: '/api/users/users/1',
      headers: { 'x-request-id': 'trace-abc.123' },
    });
    assert.equal(res.headers['x-request-id'], 'trace-abc.123');
    assert.equal(res.json().requestId, 'trace-abc.123');
  });

  it('replaces an unsafe caller request id', async () => {
    const res = await gateway.inject({
      method: 'GET',
      url: '/health/live',
      headers: { 'x-request-id': 'bad id <script>' },
    });
    assert.match(String(res.headers['x-request-id']), /^[0-9a-f-]{36}$/);
  });

  it('unknown route -> 404 JSON without stack', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/nope?secret=1' });
    assert.equal(res.statusCode, 404);
    const body = res.json();
    assert.equal(body.error, 'Not Found');
    assert.equal(body.message, 'Route GET /nope not found');
    assert.ok(body.requestId);
    assert.equal(body.stack, undefined);
  });

  it('upstream 500 is passed through as the upstream sent it', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/api/users/boom' });
    assert.equal(res.statusCode, 500);
  });

  it('sets security headers (helmet)', async () => {
    const res = await gateway.inject({ method: 'GET', url: '/health/live' });
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
  });
});

describe('gateway edge cases', () => {
  it('unreachable upstream -> 502 JSON, no internals leaked', async () => {
    const app = await buildApp(
      loadConfig({ LOG_LEVEL: 'silent', GATEWAY_UPSTREAMS: 'dead=http://127.0.0.1:1' }),
    );
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dead/x' });
      assert.equal(res.statusCode, 502);
      assert.equal(res.json().message, 'Upstream "dead" is unavailable');
      assert.doesNotMatch(res.body, /ECONNREFUSED|127\.0\.0\.1/);
    } finally {
      await app.close();
    }
  });

  it('rate limit -> 429 after RATE_LIMIT_MAX requests', async () => {
    const app = await buildApp(
      loadConfig({ LOG_LEVEL: 'silent', RATE_LIMIT_MAX: '2', GATEWAY_UPSTREAMS: '' }),
    );
    try {
      const codes: number[] = [];
      for (let i = 0; i < 3; i++) {
        codes.push((await app.inject({ method: 'GET', url: '/nope' })).statusCode);
      }
      assert.deepEqual(codes, [404, 404, 429], 'unknown routes are rate limited too');
      // health is exempt
      assert.equal((await app.inject({ method: 'GET', url: '/health/live' })).statusCode, 200);
    } finally {
      await app.close();
    }
  });

  it('rate limit applies to proxied routes', async () => {
    const upstream = await startUpstream();
    const app = await buildApp(
      loadConfig({ LOG_LEVEL: 'silent', RATE_LIMIT_MAX: '2', GATEWAY_UPSTREAMS: `u=${upstream.url}` }),
    );
    try {
      const codes: number[] = [];
      for (let i = 0; i < 3; i++) {
        codes.push((await app.inject({ method: 'GET', url: '/api/u/users/1' })).statusCode);
      }
      assert.deepEqual(codes, [200, 200, 429]);
    } finally {
      await app.close();
      await upstream.app.close();
    }
  });

  it('CORS disabled by default, enabled for configured origins', async () => {
    const off = await buildApp(loadConfig({ LOG_LEVEL: 'silent' }));
    const on = await buildApp(
      loadConfig({ LOG_LEVEL: 'silent', CORS_ORIGINS: 'http://localhost:5173' }),
    );
    try {
      const h = { origin: 'http://localhost:5173' };
      const a = await off.inject({ method: 'GET', url: '/health/live', headers: h });
      const b = await on.inject({ method: 'GET', url: '/health/live', headers: h });
      assert.equal(a.headers['access-control-allow-origin'], undefined);
      assert.equal(b.headers['access-control-allow-origin'], 'http://localhost:5173');
    } finally {
      await off.close();
      await on.close();
    }
  });
});
