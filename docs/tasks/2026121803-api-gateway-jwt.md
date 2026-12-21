# 2026121803 — API Gateway: Fastify core + JWT guest auth

- **Mã task:** 2026121803
- **Status:** PLANNED — chờ Architect (Takan) duyệt plan. Chưa có dòng code nào được viết.
- **Mode:** Spec-only (`.ai/CONTEXT.md` § 1). Standing rule: plan trước, duyệt rồi mới code.
- **Risk:** HIGH — driver: identity/authentication (`.ai/CONTEXT.md` § 1 risk floor). Reversible: chỉ code mới trong `src/app_gateway`, chưa deploy, chưa có user data.
- **Class:** SOFT (layout, thư viện); token format là HARD-ish khi client Cocos bắt đầu dùng.
- **AI-OS:** 1.4.0
- **Workspace:** local `E:\Study\GameDemo`, `src/app_gateway` (pnpm, Fastify 5).

## 1. Requirement

Từ voice call 2026-12-18: implement API Gateway bằng Fastify, có authentication bằng JWT.
Nguồn spec: `docs/00_Sources/Kế hoạch demo game bắn xe tăng (backend showcase).pdf`:
- "Guest login bằng nickname (JWT)"; "Client login guest qua gateway, nhận JWT".
- `.env` chứa "JWT secret" (→ HS256, secret từ env, không commit).
- Gateway = HTTP API + lobby WebSocket; Caddy `reverse_proxy gateway:3000`.
- "rate limit login và WebSocket connect".
- Match token do **matchmaker** ký (không phải gateway) — ngoài scope task này.

Acceptance criteria:
- AC1. `pnpm install --frozen-lockfile && pnpm -F app_gateway build && pnpm -F app_gateway typecheck` exit 0.
- AC2. `GET /health/live` → 200 `{"status":"ok"}`; `GET /health/ready` → 200 + danh sách upstream.
- AC3. `POST /auth/guest {"nickname":"Takan"}` → 200 `{ accessToken, refreshToken, tokenType:"Bearer", expiresIn, refreshExpiresIn, user:{ id, nickname } }`. `id` = UUID mới, token HS256 có `sub`, `nickname`, `role:"guest"`, `iat`, `exp`, `iss`, `aud`.
- AC4. Nickname sai schema (rỗng, >16 ký tự, ký tự ngoài `[\p{L}\p{N}_ -]`) → 400 JSON, không stack.
- AC5. `GET /auth/me` có Bearer hợp lệ → 200 claims; thiếu/sai chữ ký/hết hạn/sai `iss`/`aud`/`alg:none` → 401 JSON với code riêng (`AUTH_MISSING`, `AUTH_INVALID`, `AUTH_EXPIRED`).
- AC6. `/api/<svc>/*` (proxy tới `GATEWAY_UPSTREAMS`) bắt buộc JWT; gateway **xoá** mọi header `x-user-*` client gửi lên rồi set `x-user-id`, `x-user-role`, `x-request-id` từ token/request. Upstream không bao giờ tin header từ client.
- AC7. Upstream chết → 502/503/504 JSON (không 500).
- AC8. Mọi response có `x-request-id` (giữ id client nếu hợp lệ, không thì UUID).
- AC9. `POST /auth/guest` vượt `AUTH_RATE_LIMIT_MAX`/phút/IP → 429; global rate limit riêng cho phần còn lại.
- AC10. Env thiếu/sai (`JWT_SECRET` < 32 bytes, `PORT=abc`, `GATEWAY_UPSTREAMS` lỗi format) → exit ≠ 0, log tên biến sai, **không log giá trị secret**.
- AC11. SIGTERM → ngừng nhận connection, `app.close()`, exit 0 (timeout 10s rồi force exit 1).
- AC13. Boot: gateway tạo MySQL và Redis qua factory của `@game/shared` (`createMySql`, `createRedis`). Không RabbitMQ (Q4, Takan 2026-12-18). Dependency nào không kết nối được trong timeout → exit ≠ 0, log host:port, không log password.
- AC14. `GET /health/ready` ping MySQL/Redis song song (timeout 500ms mỗi cái): đủ → 200; thiếu → 503 kèm trạng thái từng dependency. `/health/live` không đụng dependency (để Docker không restart gateway khi DB chậm).
- AC15. `POST /auth/guest` lưu user vào MySQL bảng `users` (`id` UUID, `nickname`, `role`, `created_at`); `sub` của token = `users.id`.
- AC16. `POST /auth/logout` (Bearer) → access token bị revoke (`SET auth:revoked:<jti> 1 EX <giây còn lại tới exp>`) **và** cả refresh family bị xoá; dùng lại → 401 `AUTH_REVOKED`.
- AC20. `POST /auth/refresh {refreshToken}` hợp lệ → 200 cặp token **mới** (rotation); refresh token cũ hết hiệu lực ngay (atomic `GETDEL`, 2 request song song chỉ 1 cái thắng).
- AC21. Refresh token đã dùng rồi bị gửi lại (dấu hiệu bị đánh cắp) → 401 `AUTH_REFRESH_REUSED` và **cả family** bị revoke (kẻ trộm lẫn người thật đều phải login lại).
- AC22. Refresh token hết hạn/không tồn tại/sai format → 401 `AUTH_REFRESH_INVALID`; access token **không** dùng được ở `/auth/refresh` và ngược lại. Redis lỗi lúc verify → 503 (fail-closed, không cho qua).
- AC17. Rate limit (global + login) dùng Redis store → đúng khi chạy nhiều replica gateway.
- ~~AC18. publish `user.guest_created` lên RabbitMQ~~ — bỏ (Q4: gateway chưa dùng RabbitMQ).
- AC19. SIGTERM: thứ tự đóng = HTTP server (chờ request đang chạy) → Redis → MySQL. Tất cả trong `onClose` hook, tổng timeout 10s.
- AC12. Listen `0.0.0.0:${PORT}` (Docker/Caddy reach được; code hiện tại chỉ bind localhost mặc định).

## 2. Context read

- `CLAUDE.md`, `.ai/CONTEXT.md` § 0–4, `CURRENT.md` ("no code yet" — stale), `INVARIANTS.md` (none), `DECISIONS.md` (none), `BOUNDARIES.md` (none).
- Local `src/app_gateway`: `main.ts` (Fastify hello world, `fastify: any`, không TS tooling, không build script), `routes/auth.ts` (placeholder), `routes/profile.ts` (rỗng), thư mục rỗng `controllers/ infra/ middlewares/`. Dependency `"@game/shared": "*"`.
- Local `src/shared/infra/dataConnector/{mysql,redis,rabbit}Connector.ts`: **file rỗng** — thread khác đang làm, task này không đụng.
- GitHub PR #3 (draft): gateway skeleton Fastify 5 ở `services/gateway` đã test xong config/health/proxy/errors/request-id/rate-limit/graceful shutdown → **port lại** logic đó, không viết lại từ đầu.
- npm registry 2026-12-18: fastify 5.12.10, @fastify/jwt 10.2.9 (dùng fast-jwt), @fastify/http-proxy 11.7.2.

## 3. Known / Inferred / Unknown

- KNOWN: Fastify, pnpm, Docker, guest JWT qua gateway, JWT secret trong `.env`.
- INFERRED: HS256 vì plan nói "JWT secret" và chỉ gateway ký/verify access token. Guest không cần DB: identity = UUID trong token, mất token = guest mới (chấp nhận cho guest).
- UNKNOWN / cần anh chốt (xem § 8).

## 4. Technical debt phát hiện (nói thẳng)

Phối hợp với task 2026121802 (shared connectors, thread khác): task đó tạo `pnpm-workspace.yaml` và hỏi (Q2) ai xoá lock riêng của gateway. Task này **không tạo lại** workspace file; nếu 2026121802 merge trước thì dùng luôn, nếu chưa thì task này tạo đúng nội dung đó (`packages: ['src/*']`). Việc xoá `src/app_gateway/pnpm-lock.yaml` + đổi sang `workspace:*` thuộc task này.


1. **pnpm bỏ qua field `"workspaces"` trong root `package.json`** — đó là cú pháp npm/yarn. pnpm cần `pnpm-workspace.yaml`. Hiện tại `src/app_gateway` đang có lockfile riêng → `@game/shared: "*"` sẽ resolve lên npm registry (không tồn tại / hoặc package lạ trùng tên — supply-chain risk) chứ không phải `src/shared`. Fix: thêm `pnpm-workspace.yaml` (`packages: ["src/*"]`), đổi thành `"@game/shared": "workspace:*"`, xoá lock riêng của gateway, một lock ở root.
2. `main.ts` chạy `.ts` bằng Node 24 native type stripping nhưng không có `typescript`, không `tsconfig`, type toàn `any` → không ai typecheck. Fix: `tsconfig` strict + `erasableSyntaxOnly` (giữ chạy được bằng type stripping), `tsc --noEmit` làm typecheck, `tsc` build ra `dist/` cho Docker.
3. Layout local (`src/app_gateway`) khác PR #3 (`services/gateway`). Task này đi theo local; PR #3 nên đóng sau khi task này merge (không giữ 2 gateway).
4. `.ai/CURRENT.md` ghi "no code yet" — sai; sẽ cập nhật trong cùng commit.

## 5. Impact

- Sửa: root `package.json` (thêm scripts; key `workspaces` vô hại, để nguyên), `src/app_gateway/{package.json,main.ts,routes/*}`.
- Mới: `src/app_gateway/{tsconfig*.json,src/**,test/**}`, `.env.example` (đang là file rỗng), `docs/tasks/2026121803-api-gateway-jwt.md`.
- Xoá: `src/app_gateway/pnpm-lock.yaml` (thay bằng lock root), thư mục rỗng `controllers/ middlewares/ infra/` nếu không dùng.
- Không đụng: `src/shared`, `src/game_server`, `src/match_maker`, `src/support_worker`, `src/game`.

## 6. Plan

Cấu trúc (thay `main.ts` phẳng bằng layout testable):

```
src/app_gateway/
  src/
    config.ts            # parse env 1 lần, fail fast, freeze; không log secret
    app.ts               # buildApp(config) — không listen, test bằng app.inject()
    server.ts            # listen 0.0.0.0 + graceful shutdown (SIGTERM/SIGINT)
    plugins/
      auth.ts            # @fastify/jwt: sign/verify, decorator app.authenticate, map lỗi -> 401 code
      proxy.ts           # @fastify/http-proxy /api/<name>/* ; preHandler authenticate;
                         # strip x-user-*, inject x-user-id/x-user-role/x-request-id; 502/503/504
      errors.ts          # JSON 404/500, không stack ra client
    routes/
      health.ts          # /health/live, /health/ready
      auth.ts            # POST /auth/guest, GET /auth/me (JSON schema validate)
  test/
    config.test.ts  auth.test.ts  proxy.test.ts  app.test.ts
```

1. Workspace: dùng `pnpm-workspace.yaml` của task 2026121802 (xem § 4), `"@game/shared": "workspace:*"`, 1 root lockfile. `src/app_gateway/tsconfig.json`: strict, `nodenext`, `verbatimModuleSyntax`, `erasableSyntaxOnly` (đồng bộ với `src/shared`).
2. Port từ PR #3: `config`, `errors`, `proxy`, `health`, request-id (validate header id, `requestIdHeader:false` + `genReqId`), helmet, cors, global rate-limit, graceful shutdown.
3. JWT (`@fastify/jwt`):
   - `algorithms: ['HS256']` cố định cho verify (chặn `alg:none`/alg confusion), `iss`=`JWT_ISSUER`, `aud`=`JWT_AUDIENCE`, `expiresIn`=`JWT_ACCESS_TTL` (mặc định 15m — xem § 6c), `clockTolerance` 5s.
   - `JWT_SECRET` ≥ 32 bytes, check lúc boot.
   - Payload tối thiểu: `sub`, `nickname`, `role`. Không nhét data nhạy cảm (JWT chỉ base64, không mã hoá).
   - Token chỉ đọc từ `Authorization: Bearer` (không cookie → không cần CSRF cho bước này). Lobby WS sau này sẽ verify cùng hàm `verifyAccessToken()` export từ `plugins/auth.ts`.
   - Typing: module augmentation `@fastify/jwt` `FastifyJWT { payload; user }` → `request.user` typed, không `any`.
4. Auth routes: `POST /auth/guest` (schema: nickname 1–16 ký tự, trim, unicode letter/number/space/_/-), route-level rate limit `AUTH_RATE_LIMIT_MAX` (mặc định 10/phút/IP). `GET /auth/me`.
5. Proxy: mọi `/api/*` qua `app.authenticate` trước khi forward. Header sanitize ở `rewriteRequestHeaders`.
6. Scripts gateway: `dev` (`node --watch src/server.ts`, native type stripping), `build` (tsc → `dist/`), `typecheck` (`tsc --noEmit`), `test` (`node --test`, `node:test` — không thêm framework, không cần tsx), `start` (`node dist/server.js`).
7. `.env.example` với mọi biến (giá trị mẫu, không secret thật).
8. Cập nhật `.ai/CURRENT.md`.

Env mới: `PORT=3000`, `HOST=0.0.0.0`, `LOG_LEVEL`, `CORS_ORIGINS`, `TRUST_PROXY` (true sau Caddy để rate limit theo IP thật), `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `JWT_SECRET`, `JWT_ISSUER=game-demo-gateway`, `JWT_AUDIENCE=game-demo`, `JWT_ACCESS_TTL=15m`, `REFRESH_TTL=24h`, `GATEWAY_UPSTREAMS`.

Alternatives đã cân nhắc:
- RS256/EdDSA (private key ở gateway, public key cho service khác verify): đúng hơn khi nhiều service tự verify token. Hiện chỉ gateway verify và forward `x-user-id`, nên HS256 đủ và khớp plan "JWT secret". Đổi sau chỉ sửa `plugins/auth.ts`.
- `jose` thay `@fastify/jwt`: không cần, `@fastify/jwt` (fast-jwt) nhanh hơn và tích hợp decorator/hook sẵn.
- Revoke: **làm trong task này** (Redis denylist theo `jti`, xem § 6b). Refresh token: **làm trong task này** (§ 6c, Takan 2026-12-18).

Rủi ro & giới hạn ghi rõ:
- Rate limit dùng Redis store (§ 6b) → đúng với nhiều replica.
- Access 15m + refresh 24h rotating, revoke được qua logout (Redis). Redis down → request có auth trả 503 (fail-closed).

## 6b. MySQL / Redis / RabbitMQ trong gateway (bổ sung 2026-12-18, Takan: "gateway also use DB Redis and RabbitMQ")

Phụ thuộc: task 2026121802 (`@game/shared` connectors). Task này **chỉ wiring**, không viết lại connector. Code gateway bắt đầu sau khi 2026121802 merge (hoặc code song song trên interface `{ client, ping(), close() }` đã chốt).

Dùng vào việc gì (theo plan PDF + nhu cầu auth):
- **Redis**: (1) rate-limit store, (2) token revocation denylist theo `jti`, (3) sau này: matchmaking queue + subscriber `match found` cho lobby WS (task sau; task này chỉ mở sẵn connection subscriber nếu anh muốn, mặc định **không** mở để khỏi giữ connection thừa).
- **MySQL**: bảng `users` cho guest (nền cho profile, lịch sử trận, Google login sau này). **Không dùng TypeORM** (Takan 2026-12-18): `mysql2/promise` pool lấy từ MySQL connector của `@game/shared`, query viết tay, luôn parameterized (`execute` + placeholder `?`, prepared statement) — không bao giờ nối chuỗi SQL. Map row → type `User` thủ công trong repository. Schema bằng file SQL thuần `migrations/001_create_users.sql`, chạy bằng script nhỏ `pnpm -F app_gateway migrate` (bảng `schema_migrations` ghi version đã chạy); không auto-migrate lúc boot. Insert guest: `INSERT INTO users (id, nickname, role, created_at) VALUES (?, ?, 'guest', NOW(3))`, `id` = `randomUUID()` sinh ở app.
- **RabbitMQ**: **không dùng trong gateway** (Q4, Takan 2026-12-18). Gateway không phụ thuộc `@game/shared/infra/rabbit`; khi có use case thật (vd. event) sẽ là task riêng.

Cấu trúc thêm:
```
src/app_gateway/src/
  plugins/infra.ts        # fastify-plugin: tạo handle từ @game/shared, decorate app.mysql/app.redis, onClose đóng đúng thứ tự
  modules/users/          # users.types.ts, users.repository.ts (mysql2, parameterized)
  modules/auth/           # token.service.ts (sign/verify/revoke), auth.routes.ts
  migrations/             # 001_create_users.sql + scripts/migrate.ts
```
- Route handler không gọi thẳng `client` của Redis/mysql2; đi qua repository/service nhỏ → test được bằng fake, không cần Docker cho unit test.
- Env thêm: `MYSQL_HOST/PORT/USER/PASSWORD/DATABASE`, `REDIS_URL`, `DEP_CONNECT_TIMEOUT_MS=5000`, `READY_PING_TIMEOUT_MS=500`.
- Hiệu năng: verify JWT = CPU local + 1 `EXISTS` Redis/request (~<1ms trong cùng network compose). Chấp nhận; nếu thành nút cổ chai thì chuyển sang access token ngắn + không check denylist.

Test bổ sung: unit (fake repo/redis) cho revoke, fail-closed; integration (`test/*.int.test.ts`) chạy với MySQL/Redis thật qua docker compose — chạy được trong cloud sandbox, trên máy anh cần Docker Desktop.

## 6c. Refresh token (bổ sung 2026-12-18, Takan: cần refresh token để player disconnect vào lại không bị out)

Thiết kế:
- Access token: JWT HS256, **15m** (`JWT_ACCESS_TTL`). Ngắn để token lộ hết hạn nhanh.
- Refresh token: **opaque** (32 byte random, base64url), **không phải JWT** → không decode được, chỉ gateway hiểu. Lưu trên Redis dạng **SHA-256 hash** (lộ Redis dump cũng không dùng được token):
  - `auth:rt:<hash>` → `{ userId, familyId }`, `EX` = `REFRESH_TTL` (24h).
  - `auth:rtfam:<familyId>` → SET các hash đang sống của family (để revoke cả family).
  - `auth:rtused:<hash>` → `familyId`, `EX` 24h (để phát hiện reuse).
- `/auth/refresh`: `GETDEL auth:rt:<hash>` (atomic, Redis ≥ 6.2) → có: phát cặp mới cùng `familyId`, ghi `rtused`; không có nhưng có `rtused` → reuse → xoá cả family, 401; không có gì → 401. Toàn bộ bước ghi chạy trong 1 `MULTI` (hoặc Lua script) để không có trạng thái nửa vời.
- Rate limit riêng cho `/auth/refresh` (cùng `AUTH_RATE_LIMIT_MAX`).
- Client (Cocos): giữ refresh token trong local storage, gửi lại khi access token 401 `AUTH_EXPIRED` hoặc lúc reconnect lobby WS. Web build: local storage có rủi ro XSS — chấp nhận cho demo; nếu cần chặt hơn thì chuyển refresh sang cookie `HttpOnly; Secure; SameSite=Strict` ở task sau.

Nói thẳng về "player đang chơi bị disconnect":
- Refresh token giải quyết việc **gateway/lobby** không bắt login lại (access token hết hạn khi đang chơi, hoặc client mở lại app trong 24h vẫn giữ đúng guest id).
- Reconnect **vào giữa trận** thì không đi qua gateway: client nối WS thẳng tới game server bằng **match token** (matchmaker ký). Muốn vào lại trận thì game server phải giữ slot player một khoảng (vd. 30s) và match token phải còn hạn trong khoảng đó. Phần đó thuộc task game server/matchmaker, em ghi vào TODO, không làm ở đây.

Với access 15m, denylist `jti` ở AC16 chỉ còn chặn tối đa 15 phút sau logout. Giữ lại vì chi phí là 1 `EXISTS`/request; nếu sau này đo thấy tốn thì bỏ được mà không phá thiết kế.

## 7. Verification

Gate đề xuất (U-2, chưa chốt): `pnpm install --frozen-lockfile && pnpm -F app_gateway build && pnpm -F app_gateway typecheck && pnpm -F app_gateway test`.
Test cover AC2–AC10 bằng `app.inject()` + 1 upstream HTTP thật local (kiểm tra header `x-user-*` bị strip/inject đúng). AC11 chạy tay (SIGTERM). Token test: hợp lệ, sai chữ ký, hết hạn (fake clock), `alg:none`, sai `aud`, sai `iss`.

## 8. Câu hỏi cho Architect

- Q1. TTL access token guest: 24h (đề xuất, không refresh) hay ngắn hơn + refresh token ngay bây giờ?
  - **Đã trả lời 2026-12-18 (Takan, voice): có refresh token, 24h** (để player mất kết nối vào lại mượt). Plan: access 15m + refresh 24h rotating (§ 6c).
- Q6. Refresh 24h **sliding** (mỗi lần refresh gia hạn lại 24h, player hoạt động không bao giờ bị out — đề xuất) hay **absolute** (24h tính từ lúc login, hết là phải tạo guest mới)?
  - **Đã trả lời 2026-12-18 (Takan): sliding.**
- Q2. Đóng PR #3 sau khi task này xong (giữ layout `src/*` local) — đồng ý?
  - **Đã trả lời 2026-12-18 (Takan, voice): đóng PR #3** — đóng khi task này hoàn tất (gateway local thay thế).
- Q3. Gate verify ở § 7 có thành gate chính thức (U-2) không?
  - **Đã trả lời 2026-12-18 (Takan): chốt** gate `pnpm install --frozen-lockfile && pnpm -F app_gateway build && pnpm -F app_gateway typecheck && pnpm -F app_gateway test` (giải U-2; ghi vào `.ai/DECISIONS.md` + xoá U-2 ở `CONTEXT.md` § 3 trong commit implement).
- Q4. **Đã trả lời 2026-12-18 (Takan): gateway chưa dùng RabbitMQ.**
- Phụ thuộc: task 2026121802 đã merge (PR #4, 2026-12-18); `@game/shared/infra/mysql` dùng `mysql2`, không TypeORM. Wiring dùng `createMySql`/`createRedis` từ đó.
- Q5. Guest lưu MySQL bảng `users` (đề xuất) — đồng ý? Schema tối thiểu: `id` CHAR(36) PK, `nickname` VARCHAR(16), `role` VARCHAR(16), `created_at` DATETIME(3).

## 9. Approval

Chưa duyệt. Không viết code cho đến khi Takan duyệt plan này.
