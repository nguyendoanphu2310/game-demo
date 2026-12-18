import {
  Connection,
  type Consumer,
  type ConsumerHandler,
  type ConsumerProps,
  type Publisher,
  type PublisherProps,
} from 'rabbitmq-client';
import { ConnectorError, logToStderr, runOnce, type Connector, type ErrorListener } from './types.ts';

export interface RabbitConfig {
  hostname: string;
  port?: number;
  username: string;
  password: string;
  vhost?: string;
  /** Shown in the RabbitMQ management UI, e.g. the service name. */
  connectionName?: string;
  /** Startup must succeed within this time, or `createRabbit` rejects. */
  connectTimeoutMs?: number;
  heartbeatSec?: number;
  /** Errors after startup (connection lost, consumer errors). Defaults to stderr. */
  onError?: ErrorListener;
}

export interface RabbitConnector extends Connector {
  readonly connection: Connection;
  /** Publisher with publisher confirms on by default: `send()` resolves once the broker has the message. */
  createPublisher(props?: PublisherProps): Publisher;
  /**
   * Consumer that survives reconnects. Defaults: a handler that throws rejects the
   * message WITHOUT requeue (it goes to the queue's dead-letter exchange if one is
   * declared), so a poison message cannot loop; prefetch equals concurrency.
   */
  createConsumer(props: ConsumerProps, handler: ConsumerHandler): Consumer;
}

const DEFAULT_PORT = 5672;
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000;
const DEFAULT_CONCURRENCY = 1;

/**
 * Opens a RabbitMQ connection (auto-reconnecting after startup) and waits until it is up.
 * `close()` closes every consumer, then every publisher, then the connection.
 */
export async function createRabbit(cfg: RabbitConfig): Promise<RabbitConnector> {
  const port = cfg.port ?? DEFAULT_PORT;
  const vhost = cfg.vhost ?? '/';
  const endpoint = `amqp://${cfg.hostname}:${port}/${encodeURIComponent(vhost)}`;
  const onError = cfg.onError ?? logToStderr('rabbitmq');
  let started = false;

  const connection = new Connection({
    hostname: cfg.hostname,
    port,
    username: cfg.username,
    password: cfg.password,
    vhost,
    connectionTimeout: cfg.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS,
    // rabbitmq-client validates these and rejects an explicit undefined.
    ...(cfg.connectionName !== undefined && { connectionName: cfg.connectionName }),
    ...(cfg.heartbeatSec !== undefined && { heartbeat: cfg.heartbeatSec }),
  });
  // An EventEmitter 'error' with no listener crashes the process.
  connection.on('error', (err: Error) => {
    if (started) onError(err);
  });

  try {
    await connection.onConnect(cfg.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS);
    started = true;
  } catch (err) {
    // Not close(): on a connection that never came up, its promise never settles and the
    // caller would hang. unsafeDestroy() stops the retry loop and frees the socket at once.
    connection.unsafeDestroy();
    throw new ConnectorError('RabbitMQ connection failed', endpoint, err);
  }

  const publishers = new Set<Publisher>();
  const consumers = new Set<Consumer>();

  const createPublisher = (props: PublisherProps = {}): Publisher => {
    const publisher = connection.createPublisher({ confirm: true, ...props });
    publishers.add(publisher);
    return publisher;
  };

  const createConsumer = (props: ConsumerProps, handler: ConsumerHandler): Consumer => {
    const concurrency = props.concurrency ?? DEFAULT_CONCURRENCY;
    const consumer = connection.createConsumer(
      { requeue: false, qos: { prefetchCount: concurrency }, ...props, concurrency },
      handler,
    );
    consumer.on('error', (err: Error) => onError(err));
    consumers.add(consumer);
    return consumer;
  };

  const ping = async (): Promise<void> => {
    if (!connection.ready) {
      throw new ConnectorError('RabbitMQ not ready', endpoint, 'connection down or blocked');
    }
  };

  const close = runOnce(async () => {
    // Consumers first so in-flight messages are acked before the channel goes away.
    await Promise.allSettled([...consumers].map((c) => c.close()));
    await Promise.allSettled([...publishers].map((p) => p.close()));
    await connection.close();
  });

  return { connection, createPublisher, createConsumer, ping, close };
}
