import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// AC9: after close(), nothing keeps the event loop alive, so the process exits on its own.
// Runs in a child process: a leaked socket or timer would make it hang past the deadline.
test('AC9: process exits by itself after closing all three connectors', async () => {
  const dist = (p: string) => JSON.stringify(fileURLToPath(new URL(`../infra/dataConnector/${p}`, import.meta.url)));
  const script = `
    import { createMySql } from ${dist('mysqlConnector.js')};
    import { createRedis } from ${dist('redisConnector.js')};
    import { createRabbit } from ${dist('rabbitConnector.js')};
    import { mysqlEnv, redisEnv, rabbitEnv } from ${JSON.stringify(fileURLToPath(new URL('./env.js', import.meta.url)))};
    const all = [await createMySql(mysqlEnv()), await createRedis(redisEnv()), await createRabbit(rabbitEnv())];
    all[2].createPublisher();
    all[2].createConsumer({ queue: 'test.ac9', queueOptions: { exclusive: true } }, async () => {});
    await Promise.all(all.map((c) => c.ping()));
    await Promise.all(all.map((c) => c.close()));
  `;
  const child = spawn(process.execPath, ['--input-type=module', '-e', script], { stdio: ['ignore', 'inherit', 'inherit'] });
  const deadline = setTimeout(() => child.kill('SIGKILL'), 10_000);
  const [code, signal] = await new Promise<[number | null, string | null]>((r) => child.on('exit', (c, s) => r([c, s])));
  clearTimeout(deadline);
  assert.equal(signal, null, 'child had to be killed: something kept the event loop alive');
  assert.equal(code, 0);
});
