import { Redis, type RedisOptions } from 'ioredis';
import { ConnectorError, logToStderr, runOnce, type Connector, type ErrorListener } from './types.ts';

export interface RedisConfig {
  host: string;
  port?: number;
  username?: string;
  password?: string;
  db?: number;
  /** Prepended to every key, e.g. `game:`. */
  keyPrefix?: string;
  tls?: RedisOptions['tls'];
  /** Startup must succeed within this time, or `createRedis` rejects. */
  connectTimeoutMs?: number;
  /** Retries of one command while reconnecting, before it fails. */
  maxRetriesPerRequest?: number;
  /** Errors after startup (lost connection, reconnect failures). Defaults to stderr. */
  onError?: ErrorListener;
}

export interface RedisConnector extends Connector {
  readonly client: Redis;
}

const DEFAULT_PORT = 6379;
const DEFAULT_CONNECT_TIMEOUT_MS = 5_000;
const DEFAULT_MAX_RETRIES_PER_REQUEST = 2;
const RECONNECT_STEP_MS = 100;
const RECONNECT_MAX_DELAY_MS = 2_000;
const QUIT_TIMEOUT_MS = 2_000;

/**
 * Opens one Redis connection and waits until it is ready.
 *
 * Startup fails fast: no reconnect loop before the first successful connect.
 * After that, ioredis reconnects with capped backoff.
 * A subscriber (pub/sub) needs its own connection: call this factory again for it.
 */
export async function createRedis(cfg: RedisConfig): Promise<RedisConnector> {
  const port = cfg.port ?? DEFAULT_PORT;
  const endpoint = `redis://${cfg.host}:${port}/${cfg.db ?? 0}`;
  const connectTimeout = cfg.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
  let started = false;

  const client = new Redis({
    host: cfg.host,
    port,
    username: cfg.username,
    password: cfg.password,
    db: cfg.db,
    keyPrefix: cfg.keyPrefix,
    tls: cfg.tls,
    lazyConnect: true,
    connectTimeout,
    maxRetriesPerRequest: cfg.maxRetriesPerRequest ?? DEFAULT_MAX_RETRIES_PER_REQUEST,
    // null stops retrying: used until the first connect succeeds, so startup cannot hang.
    retryStrategy: (attempt) =>
      started ? Math.min(attempt * RECONNECT_STEP_MS, RECONNECT_MAX_DELAY_MS) : null,
  });

  const onError = cfg.onError ?? logToStderr('redis');
  // Startup errors are reported by the rejected connect() below, not by the listener.
  client.on('error', (err: Error) => {
    if (started) onError(err);
  });

  try {
    await client.connect();
    started = true;
  } catch (err) {
    client.disconnect();
    throw new ConnectorError('Redis connection failed', endpoint, err);
  }

  const ping = async (): Promise<void> => {
    await client.ping();
  };

  const close = runOnce(async () => {
    if (client.status === 'end') return;
    // quit() resolves on Redis' OK, before the socket is gone: wait for 'end' too.
    // disconnect() is the fallback when Redis does not answer in time.
    const ended = new Promise<void>((resolve) => client.once('end', () => resolve()));
    const timer = setTimeout(() => client.disconnect(), QUIT_TIMEOUT_MS);
    try {
      await client.quit();
    } catch {
      client.disconnect();
    }
    await ended;
    clearTimeout(timer);
  });

  return { client, ping, close };
}
