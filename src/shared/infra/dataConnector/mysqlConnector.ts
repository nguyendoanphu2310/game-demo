import { createPool, type Pool, type PoolOptions } from 'mysql2/promise';
import { ConnectorError, runOnce, type Connector } from './types.ts';

export interface MySqlConfig {
  host: string;
  port?: number;
  user: string;
  password: string;
  database: string;
  /** Max open connections in the pool. */
  connectionLimit?: number;
  /**
   * Max callers waiting for a free connection. When full, a query fails fast
   * instead of piling up in memory under load. 0 means unbounded.
   */
  queueLimit?: number;
  connectTimeoutMs?: number;
  ssl?: PoolOptions['ssl'];
  /**
   * MySQL 8 `caching_sha2_password` over a non-TLS connection needs the server's RSA key.
   * mysql2 refuses to fetch it by default: a man in the middle could swap the key and
   * recover the password. Set true only on a trusted network (local Docker), otherwise use `ssl`.
   */
  allowPublicKeyRetrieval?: boolean;
}

export interface MySqlConnector extends Connector {
  /** Use `pool.execute(sql, params)` (prepared, parameterized) for queries. */
  readonly pool: Pool;
}

const DEFAULT_PORT = 3306;
const DEFAULT_CONNECTION_LIMIT = 10;
const DEFAULT_QUEUE_LIMIT = 1000;
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000;
const IDLE_TIMEOUT_MS = 60_000;

/**
 * Opens a MySQL connection pool and checks it with one `SELECT 1`.
 * Rejects with a {@link ConnectorError} (no password in it) when MySQL cannot be reached.
 */
export async function createMySql(cfg: MySqlConfig): Promise<MySqlConnector> {
  const port = cfg.port ?? DEFAULT_PORT;
  const endpoint = `mysql://${cfg.host}:${port}/${cfg.database}`;
  const connectionLimit = cfg.connectionLimit ?? DEFAULT_CONNECTION_LIMIT;

  const pool = createPool({
    host: cfg.host,
    port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    ssl: cfg.ssl,
    allowPublicKeyRetrieval: cfg.allowPublicKeyRetrieval ?? false,
    connectionLimit,
    maxIdle: connectionLimit,
    idleTimeout: IDLE_TIMEOUT_MS,
    queueLimit: cfg.queueLimit ?? DEFAULT_QUEUE_LIMIT,
    waitForConnections: true,
    connectTimeout: cfg.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS,
    enableKeepAlive: true,
    namedPlaceholders: true,
    // Store and read DATETIME as UTC; BIGINT ids come back as strings so they never lose precision.
    timezone: 'Z',
    supportBigNumbers: true,
    bigNumberStrings: true,
  });

  const ping = async (): Promise<void> => {
    await pool.query('SELECT 1');
  };

  try {
    await ping();
  } catch (err) {
    await pool.end().catch(() => undefined);
    throw new ConnectorError('MySQL connection failed', endpoint, err);
  }

  return { pool, ping, close: runOnce(() => pool.end()) };
}
