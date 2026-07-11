# 项目说明 (Project Description)

## 1. 项目定位

**BarkBridge** 是一个基于 Web 的 **Bark 推送管理中台**。它解决的核心问题是：Bark 原生服务需要在调用端明文持有设备 Key，难以在团队/多用户场景下安全、可控地分发推送能力。

BarkBridge 采用**代理推送 + 好友关系 + 用户组权限**的模型：

- 用户注册后进入「待审核」状态，审核通过后成为「普通用户」；
- 用户添加自己的 Bark 推送服务器（Key 在后端 AES 加密存储，接口全程脱敏）；
- 用户之间建立「好友」关系后，可以从好友配置的服务器列表中选择其一，由**后端代理**向好友设备发送自定义推送；
- 管理员拥有独立后台，负责审核用户、管理用户组权限、封禁、速率控制与消息审计。

一句话概括：**让「谁能向谁的设备推送什么」变得可管理、可审计、可授权。**

---

## 2. 核心特性

| 分类 | 特性 |
| --- | --- |
| 账户 | 登录 / 注册（注册即待审核）；登录失败区分封禁 / 紧急安全 / 凭据错误；JWT 双令牌（Access 15m + Refresh 7d，jti 存 Redis，支持轮换与全设备登出）。 |
| 推送 | 主界面选择好友 + 服务器（不暴露 Key）；支持标题/副标题/正文（txt / markdown）与完整 Bark 高级参数；后端代理 JSON POST，10s 超时，按错误类型差异化提示。 |
| 个人配置 | 推送服务器增删改查与默认设置；改密后强制全设备登出；拒绝推送模式 / 紧急安全模式（带二次确认）。 |
| 好友 | 按用户名申请；审核通过/拒绝（可开启通过通知）；备注；删除；查看好友的服务器。 |
| 历史 | 当前用户推送记录分页查询。 |
| 用户组权限 | 每个用户组可对「接口权限」与「页面权限」逐条设置 **允许 / 拒绝**，未列出项按默认策略（默认允许 / 默认拒绝）处理；内置三套预设。前端路由与后台菜单按当前用户组权限动态显隐。 |
| 服务器验证 | 新增/编辑服务器时自动 `GET` 服务器根地址，Bark 服务器返回 **200 且响应含 `ok`** 即标记「已验证」；个人页支持手动重新验证。 |
| 访问日志 | 全局中间件记录每次 API 请求的 方法 / 路径 / 状态码 / 耗时 / 客户端 IP / User-Agent，后台「访问日志」页可按用户、方法、状态码、路径筛选。 |
| 后台管理 | 仪表盘统计、全部消息管理与一键封禁、用户管理（改信息 / 重置密码 / 强制登出 / 封禁解禁 / 安全模式 / 创建普通或虚拟用户）、用户组管理。 |

---

## 3. 用户组与权限模型

### 3.1 三套内置预设

| 预设 | defaultEffect | 说明 |
| --- | --- | --- |
| 待审核 (Pending) | 默认拒绝 | 仅开放个人资料相关接口/页面，其余一律拒绝，等待管理员审核。 |
| 普通用户 (Normal) | 默认允许 | 开放常规推送、好友、历史、个人配置能力。 |
| 系统管理员 (Admin) | 始终放行 | 角色判定为管理员，跳过细粒度权限校验。 |

> 自定义用户组可在内置三套行为基础上，覆盖单独接口/页面的 允许/拒绝 策略。

### 3.2 权限判定流程

```
请求到达
  → JwtAuthGuard   解析 JWT，注入当前用户（含 roles / 用户组权限 / defaultEffect）
  → RolesGuard     校验角色（如 /admin/* 需 admin）
  → PermissionGuard 对照 @Perms 声明：
        无声明            → 放行
        用户为 admin      → 放行
        命中 deny         → 403
        命中 allow        → 放行
        均无               → 按用户组 defaultEffect
  → RateLimitGuard  按用户组 rps/rpm/rph/rpd（Redis 滑动窗口）限速，超限 429
```

### 3.3 权限代码（注册表 `PERMISSIONS`）

- **接口权限 (api)**：`api:push:send`、`api:push:server:manage`、`api:friend:manage`、`api:history:view`、`api:profile:edit`
- **页面权限 (page)**：`page:push`、`page:profile`、`page:friends`、`page:history`、`page:admin:dashboard`、`page:admin:users`、`page:admin:groups`、`page:admin:messages`、`page:admin:logs`

---

## 4. 技术架构

### 4.1 分层

```
Vue 3 前端（Vite + Element Plus + Pinia + Vue Router + Tailwind）
        │  axios（自动刷新令牌）
        ▼
Nginx（仅生产：静态托管 + /api 反代）  ── 或开发期 Vite 代理
        │  HTTP /api/v1
        ▼
NestJS 后端（TypeScript，模块化）
  中间件： LoggingMiddleware（最前）→ BanMiddleware
  全局守卫： JwtAuthGuard → RolesGuard → PermissionGuard → RateLimitGuard
  领域模块： Auth / Users / UserGroups / PushServers / Friends / Push / Bans / Audit / Admin / Bootstrap / Health
        │
        ├── MySQL 8.0（TypeORM 持久化）
        ├── Redis（刷新令牌 jti、限速、封禁状态）
        └── Bark 服务器（后端代理 JSON POST，远端推送）
```

### 4.2 技术栈

| 层 | 技术 |
| --- | --- |
| 后端 | Node.js + NestJS 10 + TypeScript，TypeORM（MySQL），Passport-JWT，ioredis，axios，class-validator / class-transformer |
| 前端 | Vue 3 + TypeScript + Vite 5 + Element Plus + Pinia + Vue Router 4 + Tailwind CSS |
| 数据库 | MySQL 8.0（utf8mb4） |
| 缓存 / 限速 / 刷新令牌 | Redis 7 |
| 部署 | Docker Compose（backend + web + mysql + redis） |

---

## 5. 关键安全设计

- **双令牌**：Access 短效（15min）、Refresh 长效（7d）且 `jti` 存 Redis。支持令牌轮换、全设备登出与即时失效（封禁/安全模式）。
- **速率限制**：基于用户组的 `rps/rpm/rph/rpd`（-1 表示不限），Redis 滑动窗口实现，超限返回 429。
- **推送 Key 加密**：AES-256-GCM 入库加密、读取解密，所有对外接口仅返回服务器名称与是否默认，绝不泄露 Key。
- **代理推送**：推送由后端统一发起 JSON POST，超时 10s，完整记录推送历史；失败按错误类型返回差异化错误码（403 设备拒绝 / 423 紧急安全 / 502 代理失败）。
- **统一响应**：`{ code, message, data }`，全局异常过滤器映射规范错误码，便于前端一致提示。
- **访问日志可追溯**：无论请求成功或在守卫/封禁阶段被拒，均落库 `api_logs`，支撑审计与排障。

---

## 6. 数据模型（核心实体）

| 实体 | 说明 |
| --- | --- |
| `User` | 用户：昵称、用户名、密码（bcrypt）、状态（待审核/正常/封禁）、用户组、安全模式标记。 |
| `UserGroup` | 用户组：`defaultEffect`（allow/deny）+ `permissions`（JSON 权限策略）。 |
| `PushServer` | 推送服务器：名称、baseUrl、加密后的 key、`verified` 验证标记、是否默认、归属用户。 |
| `Friend` | 好友关系（双向确认）。 |
| `FriendRequest` | 好友申请（待处理/通过/拒绝）。 |
| `PushHistory` | 推送历史（发起者、目标好友、服务器、内容、结果）。 |
| `Ban` | 封禁记录（用户、原因、期限）。 |
| `AuditLog` | 管理员操作审计日志。 |
| `ApiLog` | API 访问日志（方法/路径/状态码/耗时/IP/UA）。 |

> 建表与内置用户组预设见 `mysql/init/01-schema.sql`；开发环境亦可由 TypeORM `synchronize` 自动建表。

---

## 7. 目录与部署

- 仓库根：`src/`（后端）、`web/`（前端）、`mysql/`（初始化 SQL）、`docker-compose.yml`、`Dockerfile`、`web/Dockerfile`、`.env.example`。
- 一键部署：`docker compose up -d` → 前端 `http://localhost:3001`，后端 `http://localhost:3000/api/v1`，健康检查 `http://localhost:3000/health`。
- 首次启动自动执行 `01-schema.sql` 建表与内置用户组，并由 `BootstrapService` 创建默认管理员 `admin / admin123456`。

> 详细开发流程、命令与二次开发约定见 [`development.md`](./development.md)；快速上手见 [`README.md`](./README.md)。

---

## 8. 适用场景

- 团队/组织内部将 Bark 推送能力安全地分配给多名成员，而无需分发设备 Key；
- 需要记录「谁在何时向谁推送了什么」以满足审计诉求；
- 希望对不同角色/用户组开放或限制特定功能与页面的中后台系统；
- 在自有服务中集成 Bark 推送，并希望统一代理、限速与监控。

---

## 9. 许可证

MIT
