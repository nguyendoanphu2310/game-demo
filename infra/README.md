# infra — Coolify config for tank-demo

Coolify keeps its config in its own database, not in git. This folder is the source copy of every
config that is typed into the Coolify UI, so it has history and a backup. App code and the DB
access layer (ORM, migrations) are out of scope here.

Files were written by AI (Claude) at Takan's request. Values come from the setup history of
**2026-12-17** and have **not been re-checked against the live Coolify UI**. Next time you open a
resource, compare and fix whichever side is wrong.

## Rule

Edit the file here first, commit, then paste it into Coolify. Never change a field only in the UI:
nothing will tell you that git is out of date.

## Host

Oracle A1.Flex 2 OCPU / 12 GB, Oracle Linux 9, Coolify with Traefik on 80/443.
Coolify project: `tank-demo`. Ingress open: 22, 80, 443 only.

## Map: file → Coolify field

| File | Resource | Where in Coolify |
|---|---|---|
| `mysql/my.cnf` | MySQL (`mysql:9.7`) | Configuration → Custom MySQL Configuration |
| `redis/redis.conf` | Redis (`redis:8`) | Configuration → Custom Redis Configuration |
| `rabbitmq/docker-compose.yml` | RabbitMQ Service (`rabbitmq:4-management`) | Edit Compose File |
| `rabbitmq/conf.d/20-tank.conf` | RabbitMQ Service | inline `content:` in the compose above (keep both equal) |

## Fields that are not files

| Resource | Setting | Value |
|---|---|---|
| MySQL | Resource Limits | CPU 1, CPU weight 512, memory reservation 512m, memory limit 1g, memory+swap 1g (no swap) |
| MySQL | Database | `tank` |
| MySQL | Make it publicly available | off |
| MySQL | Scheduled backup | daily, 00:00 UTC (07:00 VN), keep 7, local only |
| Redis | Resource Limits | CPU 0.5, memory limit 256m, memory+swap 256m (no swap) |
| Redis | Make it publicly available | off |
| RabbitMQ | Limits | in the compose (`deploy.resources`): CPU 0.5, memory 512m |

Total infra CPU limit is 2 (the whole VM). Limits are ceilings, not reservations; MySQL has the
lower weight so the 20 Hz game server wins under contention. About 7 GB RAM is left for the apps.

## Secrets

None in git. Coolify generates the passwords (`SERVICE_USER_*`, `SERVICE_PASSWORD_*`, MySQL
root/user passwords). Apps read connection values from env; see the root `.env.example`.

## Known differences from the live server

- RabbitMQ compose in git has no `SERVICE_URL_RABBITMQ_15672` and no `ports: '${PORT}:5672'`.
  On 2026-12-17 the live compose still had both, so port 5672 was published on `0.0.0.0` (only the
  OCI Security List kept it off the Internet, and Docker's iptables rules bypass firewalld).
  To apply: paste the git version into Coolify and redeploy. Not verified yet: whether Coolify's
  template still demands the Host Port Binding field once `ports` is gone.
