// Integration tests read their endpoints from the environment. A missing variable fails
// the run loudly: a silently skipped integration test proves nothing.
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing env ${name}: test:int needs real MySQL, Redis and RabbitMQ (see src/shared/README.md § Scripts)`);
  }
  return value;
}

export const mysqlEnv = () => ({
  host: requireEnv('TEST_MYSQL_HOST'),
  port: Number(requireEnv('TEST_MYSQL_PORT')),
  user: requireEnv('TEST_MYSQL_USER'),
  password: requireEnv('TEST_MYSQL_PASSWORD'),
  database: requireEnv('TEST_MYSQL_DATABASE'),
  // Local test container, no TLS (see MySqlConfig.allowPublicKeyRetrieval).
  allowPublicKeyRetrieval: true,
});

export const redisEnv = () => ({
  host: requireEnv('TEST_REDIS_HOST'),
  port: Number(requireEnv('TEST_REDIS_PORT')),
  password: process.env.TEST_REDIS_PASSWORD || undefined,
});

export const rabbitEnv = () => ({
  hostname: requireEnv('TEST_RABBIT_HOST'),
  port: Number(requireEnv('TEST_RABBIT_PORT')),
  username: requireEnv('TEST_RABBIT_USER'),
  password: requireEnv('TEST_RABBIT_PASSWORD'),
});

/** A TCP port with nothing listening on it: connections are refused at once. */
export const CLOSED_PORT = 1;
