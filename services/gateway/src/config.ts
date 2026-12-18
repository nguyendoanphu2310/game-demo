/**
 * Gateway configuration, read once from the environment at startup.
 * Any invalid value throws ConfigError: the process must not start half-configured.
 */

export interface Upstream {
  /** Route segment: /api/<name>/* is forwarded to `url`. */
  readonly name: string;
  readonly url: string;
}

export interface GatewayConfig {
  readonly host: string;
  readonly port: number;
  readonly logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  /** Allowed CORS origins. Empty = CORS disabled (no Access-Control-* headers). */
  readonly corsOrigins: readonly string[];
  readonly rateLimit: { readonly max: number; readonly windowMs: number };
  readonly bodyLimitBytes: number;
  /** Trust X-Forwarded-* from a load balancer in front of the gateway. */
  readonly trustProxy: boolean;
  readonly upstreams: readonly Upstream[];
}

export class ConfigError extends Error {
  constructor(variable: string, reason: string) {
    super(`Invalid env ${variable}: ${reason}`);
    this.name = 'ConfigError';
  }
}

type Env = Readonly<Record<string, string | undefined>>;

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
const UPSTREAM_NAME = /^[a-z][a-z0-9-]{0,31}$/;

function intVar(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (!/^\d+$/.test(raw)) throw new ConfigError(name, `"${raw}" is not an integer`);
  const value = Number(raw);
  if (value < min || value > max) throw new ConfigError(name, `${value} is outside ${min}..${max}`);
  return value;
}

function boolVar(env: Env, name: string, fallback: boolean): boolean {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new ConfigError(name, `"${raw}" must be "true" or "false"`);
}

function listVar(env: Env, name: string): string[] {
  const raw = env[name];
  if (raw === undefined) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Format: "name=url,name=url", e.g. "auth=http://auth:3001,game=http://game:3002". */
function parseUpstreams(env: Env): Upstream[] {
  const name = 'GATEWAY_UPSTREAMS';
  const seen = new Set<string>();
  return listVar(env, name).map((entry) => {
    const eq = entry.indexOf('=');
    if (eq <= 0) throw new ConfigError(name, `"${entry}" is not name=url`);
    const upstreamName = entry.slice(0, eq).trim();
    const url = entry.slice(eq + 1).trim();
    if (!UPSTREAM_NAME.test(upstreamName)) {
      throw new ConfigError(name, `name "${upstreamName}" must match ${UPSTREAM_NAME}`);
    }
    if (seen.has(upstreamName)) throw new ConfigError(name, `duplicate name "${upstreamName}"`);
    seen.add(upstreamName);
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new ConfigError(name, `"${url}" is not a URL`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ConfigError(name, `"${url}" must be http(s)`);
    }
    return { name: upstreamName, url: parsed.origin + parsed.pathname.replace(/\/$/, '') };
  });
}

export function loadConfig(env: Env = process.env): GatewayConfig {
  const logLevel = env.LOG_LEVEL ?? 'info';
  if (!(LOG_LEVELS as readonly string[]).includes(logLevel)) {
    throw new ConfigError('LOG_LEVEL', `"${logLevel}" must be one of ${LOG_LEVELS.join(', ')}`);
  }
  return {
    host: env.HOST ?? '0.0.0.0',
    port: intVar(env, 'PORT', 3000, 1, 65535),
    logLevel: logLevel as GatewayConfig['logLevel'],
    corsOrigins: listVar(env, 'CORS_ORIGINS'),
    rateLimit: {
      max: intVar(env, 'RATE_LIMIT_MAX', 300, 1, 1_000_000),
      windowMs: intVar(env, 'RATE_LIMIT_WINDOW_MS', 60_000, 1000, 3_600_000),
    },
    bodyLimitBytes: intVar(env, 'BODY_LIMIT_BYTES', 1_048_576, 1024, 50 * 1_048_576),
    trustProxy: boolVar(env, 'TRUST_PROXY', false),
    upstreams: parseUpstreams(env),
  };
}
