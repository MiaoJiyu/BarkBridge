# 开发指南 (Development)

本文档面向**开发者**，介绍 BarkBridge 的本地开发环境搭建、常用命令、项目结构与二次开发约定。

> 产品/架构层面的总览请见 [`project_description.md`](./project_description.md)；快速上手部署请见 [`README.md`](./README.md)。

---

## 1. 环境要求

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| Node.js | ≥ 20（建议 20 LTS，已用 `node:20-alpine` 验证） | 后端与前端构建均依赖 |
| npm | ≥ 9 | 随 Node 自带 |
| MySQL | 8.0 | 字符集 `utf8mb4` |
| Redis | ≥ 6（建议 7） | 用于刷新令牌、限速、封禁状态 |
| Docker / Docker Compose | 可选 | 用于一键拉起完整环境 |

---

## 2. 仓库结构

```
BarkBridge/
├── src/                      # 后端 (NestJS)
│   ├── main.ts               # 启动入口：CORS、全局前缀、校验管道、响应拦截器、异常过滤器
│   ├── app.module.ts         # 根模块：装配子模块、全局守卫、中间件
│   ├── config/              # 配置加载与校验 (ConfigModule)
│   ├── common/              # 公共能力
│   │   ├── guards/          # JwtAuthGuard / RolesGuard / PermissionGuard / RateLimitGuard
│   │   ├── permissions/     # 权限注册表 PERMISSIONS 与解析
│   │   ├── rate-limit/      # 基于 Redis 滑动窗口的限流
│   │   ├── bans/            # 封禁中间件与 BanService
│   │   ├── crypto/          # AES-256-GCM 推送 key 加密
│   │   ├── redis/           # RedisModule (ioredis)
│   │   ├── exception/       # 统一响应拦截器 / 异常过滤器
│   │   ├── decorators/      # @Perms 等自定义装饰器
│   │   └── logging.middleware.ts  # 全局 API 访问日志中间件
│   ├── auth/                # 登录/注册/刷新/登出 (JWT 双令牌)
│   ├── users/               # 用户、个人资料、改密、安全模式
│   ├── user-groups/         # 用户组 + 细粒度权限
│   ├── push-servers/        # 推送服务器 CRUD + 验证
│   ├── friends/             # 好友关系、申请/审核
│   ├── push/                # 代理推送、历史
│   ├── bans/                # 封禁管理
│   ├── audit/               # 审计日志 + API 访问日志
│   ├── admin/               # 后台聚合接口（仪表盘/用户/组/消息）
│   ├── bootstrap/           # 启动初始化（建默认管理员、用户组预设）
│   └── health/              # /health 探活
├── web/                      # 前端 (Vue 3)
│   ├── src/
│   │   ├── api/            # 接口封装 (axios 实例 + 自动刷新令牌)
│   │   ├── stores/         # Pinia：auth、friends、servers 等
│   │   ├── router/         # 路由 + 权限门卫
│   │   ├── layouts/        # 普通布局 / 后台布局
│   │   ├── views/          # 页面：Login/Register/MainPush/Profile/Friends/History
│   │   │   └── admin/      # Dashboard/Groups/Users/Messages/Logs
│   │   ├── App.vue / main.ts / style.css
│   │   └── vite-env.d.ts
│   ├── vite.config.ts       # 开发代理 /api → http://localhost:3000
│   ├── tailwind.config.js / postcss.config.js
│   └── nginx.conf           # 生产镜像静态托管 + /api 反代
├── mysql/
│   └── init/01-schema.sql   # 建表 + 内置用户组预设
├── docker-compose.yml        # app + web + mysql + redis
├── Dockerfile / web/Dockerfile
├── .env.example              # 环境变量样例
├── package.json              # 后端脚本与依赖
├── tsconfig.json / tsconfig.build.json
└── nest-cli.json
```

---

## 3. 本地开发（不使用 Docker，推荐）

前后端分离启动，热重载（watch / HMR）。

### 3.1 准备依赖服务

本地需先有可用的 MySQL 8.0 与 Redis。可用 docker 仅拉起这两项：

```bash
docker run -d --name bb-mysql -p 3306:3306 \
  -e MYSQL_ROOT_PASSWORD=root123456 \
  -e MYSQL_DATABASE=barkbridge \
  -e MYSQL_USER=barkbridge -e MYSQL_PASSWORD=barkbridge123 \
  mysql:8.0 --default-authentication-plugin=mysql_native_password \
  --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci

docker run -d --name bb-redis -p 6379:6379 redis:7-alpine
```

> 若需与项目内置预设完全一致，可将仓库 `mysql/init/01-schema.sql` 手动导入到 `barkbridge` 库（Docker Compose 会自动挂载执行）。

### 3.2 环境变量

```bash
cp .env.example .env
```

本地开发请将 `.env` 中 `DB_HOST` / `REDIS_HOST` 改为本机地址（如 `127.0.0.1`），并确认 `CORS_ORIGINS` 包含 `http://localhost:5173`（前端开发地址）。

### 3.3 启动后端（`src/`）

```bash
npm install
npm run start:dev        # nest start --watch，默认 http://localhost:3000
# 仅类型检查/构建：
npm run build             # tsc 编译到 dist/
npx tsc -p tsconfig.build.json   # 仅类型检查（CI 友好）
```

- API 前缀：`/api/v1`（`.env` 的 `API_PREFIX`）
- 健康检查：`GET http://localhost:3000/health`（无需鉴权）
- 改代码后 Nest 自动重启；类型错误会即时打印。

### 3.4 启动前端（`web/`）

```bash
cd web
npm install
npm run dev               # Vite Dev Server → http://localhost:5173
```

前端开发服务器已配置 `/api` 代理到 `http://localhost:3000`，因此浏览器直接访问 `5173` 即可联调，无需处理跨域。

### 3.5 初始化管理员

后端 `BootstrapService` 在启动时会自动创建默认管理员（若库内不存在）：

- 用户名 / 密码：`admin` / `admin123456`（取自 `.env` 的 `ADMIN_USERNAME` / `ADMIN_PASSWORD`）
- **请在生产环境前修改 `.env` 并重建镜像。**

---

## 4. 使用 Docker Compose 开发

若希望一键拉起完整环境（含已构建前端）：

```bash
cp .env.example .env          # 已存在可跳过
docker compose up -d          # 构建并启动 mysql/redis/backend/web
```

访问：

- 前端：`http://localhost:3001`
- 后端 API：`http://localhost:3000/api/v1`
- 健康检查：`http://localhost:3000/health`

`docker-compose.yml` 中 backend 服务挂载了 `./src` 等源码目录，因此修改后端代码后容器内的 `nest start --watch` 也会热重载；前端为生产构建镜像（`web/Dockerfile` 多阶段构建 + nginx），不含 HMR，若需前端热更新请用第 3 节的本地开发方式。

查看日志：

```bash
docker compose logs -f backend
docker compose logs -f web
```

停止 / 清理：

```bash
docker compose down                 # 停止（保留数据卷）
docker compose down -v              # 停止并删除数据卷（重置 MySQL/Redis 数据）
```

---

## 5. 常用命令速查

| 命令 | 作用 |
| --- | --- |
| `npm run start:dev` | 后端热重载开发 |
| `npm run build` | 后端编译到 `dist/` |
| `npm run lint` | ESLint 自动修复 |
| `npm run typeorm` | TypeORM CLI（需配合 `ts-node`） |
| `cd web && npm run dev` | 前端热重载开发 |
| `cd web && npm run build` | 前端类型检查 + 生产构建到 `web/dist` |
| `cd web && npm run preview` | 预览前端构建产物 |
| `npx nest start` | 直接启动后端（用于捕获运行时 DI/启动错误） |

> **排错技巧**：`tsc` 仅做类型检查，无法发现 NestJS 的依赖注入（DI）装配错误。遇到 `Nest can't resolve dependencies of the XxxService (...)` 时，请用 `npx nest start`（或 `timeout 30 npx nest start | head -100`）观察 `InstanceLoader` 初始化结果与具体缺失的依赖，再修复模块的 `imports` / `exports` 或循环依赖（`forwardRef`）。

---

## 6. 配置项（`.env`）

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `NODE_ENV` | 运行环境 | development |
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

---

## 7. 二次开发约定

### 7.1 新增接口并加权限

1. 在对应模块的 Controller 方法上用 `@Perms('api:xxx')` 声明所需权限（不声明则任何登录用户可访问，受用户组 `defaultEffect` 影响）。
2. 在 `src/common/permissions/permissions.ts` 的 `PERMISSIONS` 注册表中登记该权限（类型 `api` 或 `page`），前端「用户组」页会自动读取该目录生成权限矩阵。
3. 后端 `PermissionGuard` 判定顺序：无 `@Perms` → 放行；管理员 → 放行；命中 `deny` → 403；命中 `allow` → 放行；否则按用户组 `defaultEffect`（allow/deny）处理。

### 7.2 新增实体 / 数据表

- 在模块 `entities/` 中定义 `@Entity()`，并在 `app.module.ts` 的 TypeORM `entities` 数组登记。
- 开发环境 `synchronize` 开启，TypeORM 会自动建表；生产环境请通过 `mysql/init/*.sql` 维护迁移，并将 `synchronize` 关闭。
- 需要被根模块或其它模块注入 repository 时，所在模块的 `TypeOrmModule.forFeature([X])` 必须在 `exports` 中导出。

### 7.3 跨模块循环依赖

`PushService` ↔ `FriendsService` 存在相互调用。处理规则：

- 模块层：`imports: [forwardRef(() => OtherModule)]`
- 服务层构造函数：`@Inject(forwardRef(() => OtherService)) private readonly other: OtherService`

### 7.4 统一响应与异常

- 所有成功响应经 `ResponseInterceptor` 包装为 `{ code, message, data }`。
- 业务异常使用 `HttpExceptionFilter` 映射为规范错误码；前端按 `code` 差异化提示（如封禁 423、凭据错误、代理失败 502 等）。

### 7.5 访问日志

`LoggingMiddleware` 注册在中间件链最前端，通过 `res.on('finish')` 在响应完成后落库，可记录被守卫/封禁拒绝（401/403/423）的请求。改路由/中间件顺序时，**必须保证日志中间件最先执行**。

---

## 8. 常见问题

- **启动报 `getaddrinfo EAI_AGAIN mysql` / `redis`**：MySQL/Redis 不可达。检查 `.env` 的 `DB_HOST/REDIS_HOST` 是否正确，以及对应服务是否启动。
- **管理员登录后所有后台页被拒**：检查前端 `auth.ts` 的 `isAdmin` 取值依赖 `roles` 字段，确保后端 `toSafeUser` 正确返回 `roles`（历史曾因缺失该字段导致此问题）。
- **Docker 容器内连不上数据库**：compose 网络内应使用服务名（`mysql`/`redis`），而非 `127.0.0.1`；compose 已用 `environment` 覆盖 `DB_HOST`/`REDIS_HOST`。
- **前端改完不生效（Docker）**：`web` 镜像为构建产物，需重新 `docker compose up -d --build web`；开发期建议用第 3 节的本地 `npm run dev`。

---

## 9. 生产构建

```bash
# 后端
npm run build                # 产出 dist/，生产用 node dist/main

# 前端
cd web && npm run build      # 产出 web/dist，由 nginx 托管

# 整体
docker compose up -d --build
```

生产环境请务必：修改 `JWT_SECRET`、`AES_KEY`、`ADMIN_PASSWORD`；确认 `NODE_ENV=production`（关闭 `synchronize`）；配置可信 `CORS_ORIGINS`。
