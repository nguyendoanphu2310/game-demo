import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ConfigError, loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('applies defaults on an empty env', () => {
    const c = loadConfig({});
    assert.equal(c.port, 3000);
    assert.equal(c.host, '0.0.0.0');
    assert.deepEqual(c.upstreams, []);
    assert.deepEqual(c.corsOrigins, []);
  });

  it('parses upstreams and strips a trailing slash', () => {
    const c = loadConfig({ GATEWAY_UPSTREAMS: 'auth=http://auth:3001/, game=http://game:3002' });
    assert.deepEqual(c.upstreams, [
      { name: 'auth', url: 'http://auth:3001' },
      { name: 'game', url: 'http://game:3002' },
    ]);
  });

  const bad: Array<[string, Record<string, string>]> = [
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['LOG_LEVEL', { LOG_LEVEL: 'loud' }],
    ['TRUST_PROXY', { TRUST_PROXY: 'yes' }],
    ['GATEWAY_UPSTREAMS', { GATEWAY_UPSTREAMS: 'auth' }],
    ['GATEWAY_UPSTREAMS', { GATEWAY_UPSTREAMS: 'Auth=http://a:1' }],
    ['GATEWAY_UPSTREAMS', { GATEWAY_UPSTREAMS: 'auth=ftp://a:1' }],
    ['GATEWAY_UPSTREAMS', { GATEWAY_UPSTREAMS: 'auth=http://a:1,auth=http://b:1' }],
  ];
  for (const [variable, env] of bad) {
    it(`rejects ${JSON.stringify(env)} naming ${variable}`, () => {
      assert.throws(
        () => loadConfig(env),
        (err: unknown) => err instanceof ConfigError && err.message.includes(variable),
      );
    });
  }
});
