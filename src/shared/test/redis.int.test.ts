import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRedis } from '../infra/dataConnector/redisConnector.ts';
import { ConnectorError } from '../infra/dataConnector/types.ts';
import { CLOSED_PORT, redisEnv } from './env.ts';

test('AC5: connects, pings, uses keyPrefix, and close() ends the connection', async (t) => {
  const redis = await createRedis({ ...redisEnv(), keyPrefix: 'test:' });
  t.after(() => redis.close());
  await redis.ping();
  await redis.client.set('k', 'v', 'EX', 10);
  const raw = await createRedis(redisEnv());
  t.after(() => raw.close());
  assert.equal(await raw.client.get('test:k'), 'v');
  await raw.close();

  await redis.close();
  await redis.close(); // idempotent
  assert.equal(redis.client.status, 'end');
});

test('AC6: unreachable Redis rejects quickly instead of retrying forever', async () => {
  const started = Date.now();
  const err = await createRedis({ ...redisEnv(), port: CLOSED_PORT, connectTimeoutMs: 1000 }).then(
    () => assert.fail('expected rejection'),
    (e: unknown) => e,
  );
  assert.ok(err instanceof ConnectorError);
  assert.match(err.message, new RegExp(`:${CLOSED_PORT}/0`));
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`);
});

test('AC6: wrong password rejects and does not echo it', async () => {
  const err = await createRedis({ ...redisEnv(), password: 'Wrong_redis_pw_3' }).then(
    () => assert.fail('expected rejection'),
    (e: unknown) => e,
  );
  assert.ok(err instanceof ConnectorError);
  assert.ok(!err.message.includes('Wrong_redis_pw_3'));
});
