import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMySql } from '../infra/dataConnector/mysqlConnector.ts';
import { ConnectorError } from '../infra/dataConnector/types.ts';
import { CLOSED_PORT, mysqlEnv } from './env.ts';

test('AC3: connects, pings, runs a parameterized query, and close() ends the pool', async (t) => {
  const mysql = await createMySql(mysqlEnv());
  t.after(() => mysql.close());
  await mysql.ping();
  // Integer arithmetic yields BIGINT, which bigNumberStrings returns as a string: no precision loss past 2^53.
  const [rows] = await mysql.pool.execute('SELECT :n + 1 AS v, CAST(9007199254740993 AS SIGNED) AS big, :s AS s', {
    n: 41,
    s: "x'; DROP TABLE t; --",
  });
  assert.deepEqual(rows, [{ v: '42', big: '9007199254740993', s: "x'; DROP TABLE t; --" }]);

  await mysql.close();
  await mysql.close(); // idempotent
  await assert.rejects(mysql.pool.query('SELECT 1'));
});

test('AC4: unreachable MySQL rejects with endpoint in the message and no password', async () => {
  const cfg = { ...mysqlEnv(), port: CLOSED_PORT, password: 'Unreachable_pw_42' };
  const err = await createMySql(cfg).then(
    () => assert.fail('expected rejection'),
    (e: unknown) => e,
  );
  assert.ok(err instanceof ConnectorError);
  assert.match(err.message, new RegExp(`${cfg.host}:${CLOSED_PORT}/${cfg.database}`));
  assert.ok(!err.message.includes(cfg.password));
});

test('AC4: wrong password rejects without echoing the password', async () => {
  const cfg = { ...mysqlEnv(), password: 'Wrong_pw_77' };
  const err = await createMySql(cfg).then(
    () => assert.fail('expected rejection'),
    (e: unknown) => e,
  );
  assert.ok(err instanceof ConnectorError);
  assert.match(err.message, /ER_ACCESS_DENIED_ERROR/);
  assert.ok(!err.message.includes(cfg.password));
  assert.ok(!JSON.stringify(err, Object.getOwnPropertyNames(err)).includes(cfg.password));
});
