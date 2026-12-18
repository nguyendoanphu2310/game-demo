# @game/shared

Backend infrastructure shared by the game-demo services. Built to `dist/` with `tsc`.

## Connectors

Each connector is a factory: pass a config object, get back a handle with `ping()` and `close()`.
Nothing here reads `process.env` or opens a connection at import time: the service reads its own
env, creates the handles at startup and closes them on shutdown.

```ts
import { createMySql } from '@game/shared/infra/mysql';
import { createRedis } from '@game/shared/infra/redis';
import { createRabbit } from '@game/shared/infra/rabbit';

const mysql = await createMySql({ host, user, password, database });
const redis = await createRedis({ host, password, keyPrefix: 'game:' });
const rabbit = await createRabbit({ hostname, username, password, connectionName: 'gateway' });

// Fastify example
app.decorate('mysql', mysql).decorate('redis', redis).decorate('rabbit', rabbit);
app.addHook('onClose', async () => {
  await Promise.all([rabbit.close(), redis.close(), mysql.close()]);
});
```

| Connector | Library | Notes |
|---|---|---|
| `createMySql` | `mysql2/promise` pool | `pool.execute(sql, params)` for parameterized queries. Bounded wait queue (`queueLimit`, default 1000). UTC dates, BIGINT returned as string. MySQL 8 without TLS needs `allowPublicKeyRetrieval: true` (trusted network only) or `ssl`. |
| `createRedis` | `ioredis` | Startup fails fast (no retry loop); reconnects with capped backoff afterwards. Pub/sub needs a second handle. |
| `createRabbit` | `rabbitmq-client` | Auto-reconnect. `createPublisher()` has publisher confirms on. `createConsumer()` rejects a failing message without requeue (dead-letter it with the queue's `x-dead-letter-exchange`). RabbitMQ 4 refuses transient non-exclusive queues: declare shared queues `durable: true`. |

Startup failures throw `ConnectorError`: the message names the endpoint, never the password.

## Scripts

- `pnpm --filter @game/shared build`: compile to `dist/`.
- `pnpm --filter @game/shared typecheck`
- `pnpm --filter @game/shared test:int`: integration tests against real MySQL, Redis and RabbitMQ
  (build first). They fail if the `TEST_*` variables are missing. Local example:

```sh
docker run -d --name t-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=game -e MYSQL_USER=game -e MYSQL_PASSWORD=<pw> mysql:8.4
docker run -d --name t-redis -p 6379:6379 redis:7-alpine
docker run -d --name t-rabbit -p 5672:5672 -e RABBITMQ_DEFAULT_USER=game -e RABBITMQ_DEFAULT_PASS=<pw> rabbitmq:4-management-alpine
```

Variables: `TEST_MYSQL_HOST`, `TEST_MYSQL_PORT`, `TEST_MYSQL_USER`, `TEST_MYSQL_PASSWORD`,
`TEST_MYSQL_DATABASE`, `TEST_REDIS_HOST`, `TEST_REDIS_PORT`, `TEST_REDIS_PASSWORD` (optional),
`TEST_RABBIT_HOST`, `TEST_RABBIT_PORT`, `TEST_RABBIT_USER`, `TEST_RABBIT_PASSWORD`.
