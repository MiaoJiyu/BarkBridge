# BarkBridge

基于 Web 的 **Bark 推送管理中台**。前后端分离、开箱即用，内置完整权限体系：用户注册后进入「待审核」状态，审核通过后可管理好友，并经由好友配置的 Bark 服务器向好友设备代理发送自定义推送；同时提供后台管理（审核、封禁、速率控制、消息审计）。

## 功能特性

- **登录 / 注册**：登录失败区分错误类型（封禁 / 紧急安全 / 凭据错误）；注册后账户进入待审核状态。
- **主界面推送**：好友选择、推送服务器选择（不暴露 key）、标题/副标题/正文（txt / markdown）、完整 Bark 高级参数面板；后端代理发送，10s 自动超时，按错误类型差异化提示。
- **个人配置**：推送服务器增删改查与默认设置；改密后强制全设备登出；拒绝推送模式与紧急安全模式切换（带二次确认）。
- **好友管理**：按用户名申请、审核通过 / 拒绝（可开启通过通知）、备注修改、删除。
- **消息历史**：分页查询当前用户推送记录。
- **后台管理（仅管理员）**：仪表盘统计、全部消息管理与一键封禁、用户管理（改信息 / 重置密码 / 强制登出 / 封禁解禁 / 安全模式 / 好友强制操作 / 创建普通或虚拟用户）、用户组管理（内置组 + 自定义速率限制 + **细粒度权限**）。
- **用户组权限控制**：每个用户组可针对「接口权限」与「页面权限」逐条设置允许 / 拒绝，未列出的按默认策略（默认允许 / 默认拒绝）处理；内置三个预设（待审核=默认拒绝仅开放资料、普通用户=默认允许、系统管理员=始终放行）。前端路由与后台菜单按当前用户组权限动态显隐。
- **推送服务器验证**：新增 / 编辑服务器时自动 `GET` 服务器根地址，Bark 服务器返回 200 且响应含 `ok` 即标记为「已验证」；个人页支持手动重新验证。
- **后台访问日志**：全局拦截器记录每次 API 请求的 方法 / 路径 / 状态码 / 耗时 / 客户端 IP / User-Agent，后台「访问日志」页可按用户、方法、状态码、路径筛选查看。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 后端 | Node.js + NestJS + TypeScript，TypeORM（MySQL），Passport-JWT，ioredis，axios，class-validator/transformer |
| 前端 | Vue 3 + TypeScript + Vite + Element Plus + Pinia + Vue Router + Tailwind CSS |
| 数据库 | MySQL 8.0 |
| 缓存 / 限速 / 刷新令牌 | Redis |
| 部署 | Docker Compose（app + web + mysql + redis） |

## 架构概览

```
Vue3 前端 → Nginx(静态 + /api 反向代理) → NestJS
Ban 中间件 → RateLimit 中间件(Redis 滑动窗口) → JWT 守卫 → Roles 守卫 → 细粒度权限守卫 → RateLimit 守卫
   → 领域模块 Auth/Users/Groups/PushServers/Friends/Push/Bans/Admin/Audit
     → MySQL 8.0 / Redis / Bark 服务器(代理 JSON POST)
全局 LoggingMiddleware 记录 API 访问日志（api_logs）
```

### 关键安全设计

- **双令牌**：JWT Access(15min) + Refresh(7d，jti 存 Redis，支持轮换与全设备登出 / 即时失效)。
- **速率限制**：基于用户组的 `rps/rpm/rph/rpd`（-1 不限），Redis 滑动窗口，超限返回 429。
- **推送 key 加密**：AES-256-GCM 入库加密、读取解密，接口仅返回名称与是否默认（脱敏）。
- **代理推送**：后端统一 JSON POST，超时 10s，完整记录推送历史；失败按错误类型返回差异化错误码（403 / 423 / 502）。
- **统一响应**：`{ code, message, data }`；全局异常过滤器映射规范错误码，便于前端提示。

## 快速开始（Docker Compose）

```bash
# 1. 准备环境变量（已自带示例，可直接使用）
cp .env.example .env          # 或直接使用已存在的 .env

# 2. 一键启动（MySQL + Redis + 后端 + 前端）
docker compose up -d

# 3. 访问
#    前端界面： http://localhost:3001
#    后端 API： http://localhost:3000/api/v1
#    健康检查： http://localhost:3000/health
```

首次启动会自动执行 `mysql/init/01-schema.sql` 建表与内置用户组，并由后端 bootstrap 创建默认管理员：

- 用户名：`admin`
- 密码：`admin123456`（请及时在 `.env` 中修改 `ADMIN_PASSWORD` 并重建）

普通用户注册后状态为「待审核(0)」，需在后台「用户管理」中将其用户组改为「普通用户(2)」并确认状态为「正常(1)」方可推送。

## 本地开发（不使用 Docker）

### 后端

```bash
# 依赖 MySQL 8.0 与 Redis，并配置 .env
npm install
npm run start:dev
```

### 前端

```bash
cd web
npm install
npm run dev          # http://localhost:5173，开发代理 /api → http://localhost:3000
```

## 环境变量说明

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `PORT` | 后端端口 | 3000 |
| `API_PREFIX` | API 前缀 | api/v1 |
| `DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE` | MySQL 连接 | mysql/3306/barkbridge/*** |
| `REDIS_HOST/REDIS_PORT/REDIS_PASSWORD` | Redis 连接 | redis/6379 |
| `JWT_SECRET` | JWT 签名密钥（≥32 字节随机串） | — |
| `JWT_ACCESS_EXPIRE/JWT_REFRESH_EXPIRE` | 令牌有效期 | 15m / 7d |
| `AES_KEY` | 推送 key 加密密钥（64 位 hex = 32 字节） | — |
| `CORS_ORIGINS` | 跨域白名单（逗号分隔） | — |
| `ADMIN_USERNAME/ADMIN_PASSWORD/ADMIN_NICKNAME` | 默认管理员 | admin / admin123456 |
| `BARK_PROXY_TIMEOUT` | Bark 代理超时(ms) | 10000 |

## 主要 API

| 分类 | 路径 | 说明 |
| --- | --- | --- |
| 认证 | `POST /auth/login`、`/auth/register`、`/auth/refresh`、`/auth/logout`、`/auth/logout-all` | 登录/注册/刷新/登出 |
| 用户 | `GET /users/profile`、`PUT /users/password`、`PUT /users/reject-push`、`PUT /users/emergency-mode` | 个人信息与安全设置 |
| 推送服务器 | `GET/POST/PUT/DELETE /push-servers` | 服务器 CRUD（脱敏） |
| 好友 | `GET /friends`、`GET /friends/search`、`POST /friends/request`、`GET /friends/requests`、`PUT /friends/requests/:id/accept\|reject`、`PUT /friends/:id/remark`、`DELETE /friends/:id`、`GET /friends/:id/servers` | 好友管理 |
| 推送 | `POST /push`、`GET /push/history` | 代理推送与历史 |
| 后台 | `GET /admin/dashboard`、`/admin/users`、`/admin/groups`、`/admin/push-history`、`/admin/bans`、`/admin/friend-requests` | 管理员专用（RolesGuard） |

所有受保护接口需在 `Authorization: Bearer <accessToken>` 中携带访问令牌。

## 健康检查

`GET /health` 返回 `{ status: 'ok', timestamp }`（已排除在 JWT 守卫与封禁中间件之外，仅做依赖探活语义）。

## 许可证

MIT
