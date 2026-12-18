import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createRabbit } from '../infra/dataConnector/rabbitConnector.ts';
import { ConnectorError } from '../infra/dataConnector/types.ts';
import { CLOSED_PORT, rabbitEnv } from './env.ts';

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

test('AC7: a confirmed publish reaches a consumer, which acks it', async (t) => {
  const rabbit = await createRabbit({ ...rabbitEnv(), connectionName: 'test-ac7' });
  t.after(() => rabbit.close());
  await rabbit.ping();
  const queue = `test.ac7.${randomUUID()}`;
  const got = deferred<unknown>();

  rabbit.createConsumer({ queue, queueOptions: { exclusive: true } }, async (msg) => {
    got.resolve(msg.body);
  });
  const pub = rabbit.createPublisher({ queues: [{ queue, exclusive: true }] });
  // Retry until the consumer has declared the exclusive queue on its own channel.
  await waitFor(async () => (await rabbit.connection.queueDeclare({ queue, passive: true })).consumerCount === 1);
  await pub.send(queue, { matchId: 7 });

  assert.deepEqual(await withTimeout(got.promise, 5000), { matchId: 7 });
});

test('AC8: a throwing handler dead-letters the message once, no requeue loop', async (t) => {
  const rabbit = await createRabbit(rabbitEnv());
  const queue = `test.ac8.${randomUUID()}`;
  const dlq = `${queue}.dlq`;
  t.after(async () => {
    await rabbit.connection.queueDelete(queue).catch(() => undefined);
    await rabbit.connection.queueDelete(dlq).catch(() => undefined);
    await rabbit.close();
  });
  // RabbitMQ 4 refuses transient non-exclusive queues: a shared queue must be durable.
  await rabbit.connection.queueDeclare({ queue: dlq, durable: true });
  const queueOptions = {
    durable: true,
    arguments: { 'x-dead-letter-exchange': '', 'x-dead-letter-routing-key': dlq },
  };
  let calls = 0;
  rabbit.createConsumer({ queue, queueOptions }, async () => {
    calls += 1;
    throw new Error('poison');
  });
  await waitFor(async () => (await rabbit.connection.queueDeclare({ queue, passive: true })).consumerCount === 1);
  await rabbit.createPublisher().send(queue, 'bad');

  let dead: unknown;
  await waitFor(async () => {
    const m = await rabbit.connection.basicGet({ queue: dlq, noAck: true });
    dead = m?.body;
    return m !== undefined;
  });
  assert.equal(dead, 'bad');
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(calls, 1);
});

test('AC7: unreachable RabbitMQ rejects within the timeout and does not leak the password', async () => {
  const cfg = { ...rabbitEnv(), port: CLOSED_PORT, password: 'Unreachable_amqp_pw', connectTimeoutMs: 1000 };
  const started = Date.now();
  const err = await createRabbit(cfg).then(
    () => assert.fail('expected rejection'),
    (e: unknown) => e,
  );
  assert.ok(err instanceof ConnectorError);
  assert.ok(!err.message.includes(cfg.password));
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`);
});

async function waitFor(check: () => Promise<boolean>, timeoutMs = 5000): Promise<void> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    try {
      if (await check()) return;
    } catch {
      // not there yet
    }
    if (Date.now() > until) throw new Error('waitFor timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`timeout ${ms} ms`)), ms).unref())]);
}
