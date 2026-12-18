/**
 * Contract shared by every connector in this folder.
 *
 * A connector is created by a factory that takes an explicit config object
 * (never `process.env`) and returns a handle the service owns: it decides when
 * to check health and when to close, e.g. from a Fastify `onClose` hook.
 */
export interface Connector {
  /** Resolves when the backend answers; rejects otherwise. For readiness probes. */
  ping(): Promise<void>;
  /** Releases every socket and timer the connector opened. Safe to call more than once. */
  close(): Promise<void>;
}

/** Called for asynchronous errors that happen after startup (lost connection, reconnect failure). */
export type ErrorListener = (err: Error) => void;

/**
 * Error raised when a connector cannot start. The message names the endpoint
 * (host, port, database/vhost) but never credentials; the driver's original
 * error is kept as `cause`.
 */
export class ConnectorError extends Error {
  readonly endpoint: string;

  constructor(message: string, endpoint: string, cause: unknown) {
    super(`${message} (${endpoint}): ${describeCause(cause)}`, { cause });
    this.name = 'ConnectorError';
    this.endpoint = endpoint;
  }
}

function describeCause(cause: unknown): string {
  if (cause instanceof Error) {
    const code = (cause as { code?: unknown }).code;
    return typeof code === 'string' ? `${code} ${cause.message}` : cause.message;
  }
  return String(cause);
}

/** Default sink for post-startup errors when the caller passes none. */
export const logToStderr =
  (source: string): ErrorListener =>
  (err) => {
    console.error(`[${source}]`, err);
  };

/** Makes `close()` idempotent: concurrent and repeated calls share one run. */
export function runOnce(fn: () => Promise<void>): () => Promise<void> {
  let running: Promise<void> | undefined;
  return () => (running ??= fn());
}
