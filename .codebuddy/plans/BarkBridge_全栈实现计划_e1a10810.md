---
name: BarkBridge 全栈实现计划
overview: 基于 NestJS + Vue3 + MySQL 8.0 从零搭建 Bark 推送管理中台，分 7 个阶段交付全部模块（基础设施、认证权限、好友、推送代理、后台管理、前端全量 UI、安全运维），形成可运行的开箱即用闭环。
design:
  architecture:
    framework: vue
    component: tdesign
  styleKeywords:
    - Enterprise
    - Clean
    - Card-based
    - Light Theme
    - Subtle Gradient
    - Professional
  fontSystem:
    fontFamily: PingFang SC, 思源黑体, Microsoft YaHei, sans-serif
    heading:
      size: 24px
      weight: 600
    subheading:
      size: 16px
      weight: 500
    body:
      size: 14px
      weight: 400
  colorSystem:
    primary:
      - "#2563EB"
      - "#1E40AF"
      - "#3B82F6"
    background:
      - "#F5F7FA"
      - "#FFFFFF"
      - "#EEF2F7"
    text:
      - "#1F2937"
      - "#6B7280"
    functional:
      - "#10B981"
      - "#EF4444"
      - "#F59E0B"
      - "#2563EB"
todos:
  - id: scaffold-infra
    content: 搭建项目骨架与基础设施：NestJS/Vue 工程、Docker Compose、MySQL/Redis 配置、init SQL（建组与默认管理员）
    status: completed
  - id: common-layer
    content: 实现公共层：TypeORM 实体、统一响应/异常过滤器、JWT/角色守卫、AES 加密、Redis、滑动窗口限速与封禁中间件
    status: completed
    dependencies:
      - scaffold-infra
  - id: auth-module
    content: 实现认证模块：登录/注册/刷新/登出/全设备登出，封禁与角色校验接入
    status: completed
    dependencies:
      - common-layer
  - id: user-pushserver
    content: 实现用户与推送服务器模块：profile、改密强制登出、服务器 CRUD（脱敏）、拒绝推送与紧急安全模式
    status: completed
    dependencies:
      - auth-module
  - id: friends-module
    content: 实现好友模块：申请/审核/列表/备注/删除，通过后可选通知推送
    status: completed
    dependencies:
      - auth-module
  - id: push-module
    content: 实现推送代理与历史：/push 校验与 Bark JSON POST 代理、history 分页、超时与错误码
    status: completed
    dependencies:
      - user-pushserver
      - friends-module
  - id: admin-module
    content: 实现后台管理：仪表盘、用户/用户组/消息/好友请求管理、强制操作、审计日志
    status: completed
    dependencies:
      - push-module
  - id: frontend-ui
    content: 搭建前端 UI 与页面：登录注册/推送主页/个人/好友/历史/后台各页、路由守卫与 Axios 拦截
    status: completed
    dependencies:
      - auth-module
      - user-pushserver
      - friends-module
      - push-module
      - admin-module
  - id: deploy-verify
    content: 完成部署收尾：Docker 构建、健康检查、README，端到端验证核心闭环
    status: completed
    dependencies:
      - frontend-ui
---

## 用户需求概述

基于 Web 的 Bark 推送管理中台，前后端分离，开箱即用，内置完整权限体系。用户注册后进入待审核状态，审核通过后可管理好友并经由好友配置的 Bark 服务器向好友设备代理发送自定义推送；同时提供后台管理（审核、封禁、速率控制、消息审计）。

## 核心功能

- 登录/注册：登录失败区分错误类型；注册后账户进入待审核状态。
- 主界面推送：好友列表选择、推送服务器选择（不暴露 key）、标题/副标题/正文（txt/markdown）、完整 Bark 高级参数面板；后端代理发送，10s 自动返回，按错误类型差异化提示。
- 个人配置：推送服务器增删改查与默认设置；改密后强制全设备登出；拒绝推送模式与紧急安全模式切换（带二次确认）。
- 好友管理：按用户名申请、审核通过/拒绝（可选通过通知）、备注修改、删除。
- 消息历史：分页查询当前用户推送记录。
- 后台管理（仅管理员）：仪表盘统计、全部消息管理与一键封禁、用户管理（改信息/重置密码/强制登出/封禁解禁/安全模式/好友强制操作/创建普通或虚拟用户）、用户组管理（内置组 + 自定义速率限制）。

## 关键技术约束

- 认证：JWT Access(15min)+Refresh(7天)，Bearer Token，支持轮换与全设备登出。
- 速率限制：基于用户组 rps/rpm/rph/rpd（-1 不限），Redis 滑动窗口，超限 429。
- 代理推送：后端 HTTP JSON POST，超时 10s，完整记录 history。
- 安全：密码 bcrypt/argon2；推送 key AES 加密存储、接口脱敏；CORS 白名单；前后端双重校验。
- 部署：Docker Compose（应用+MySQL+Redis），环境变量，初始化 SQL 自动建组与默认管理员，/health 健康检查。

## 技术栈

- 后端：Node.js + NestJS + TypeScript，TypeORM（MySQL 驱动），Passport-JWT，ioredis，axios，class-validator/class-transformer。
- 前端：Vue 3 + TypeScript + Vite + Element Plus，Pinia，Vue Router，Axios。
- 数据库：MySQL 8.0；缓存/限速/Refresh Token：Redis。
- 部署：Docker Compose（app + web + mysql + redis）。

## 实现方案

### 总体策略

采用分层模块化架构，后端按领域拆分为独立 NestJS Module（Auth/Users/Groups/PushServers/Friends/Push/Bans/Admin/Audit），前端按路由/布局拆分页面与 Pinia store。统一响应拦截器与异常过滤器封装 `{code,message,data}`，JWT 守卫 + 角色守卫控制权限，Redis 实现刷新令牌与滑动窗口限速。

### 关键技术决策

- **ORM 选型 TypeORM**：实体定义与规格表结构一一对应，迁移/种子脚本清晰，与 NestJS 原生集成度最高。
- **Refresh Token 存 Redis（带 jti）**：支持单设备/全设备登出、令牌轮换与封禁即时失效，避免无状态 JWT 无法撤销的问题。
- **限速用 Redis 滑动窗口而非内存令牌桶**：多实例部署下计数一致，按用户组动态读取 rps/rpm/rph/rpd；-1 直接放行。
- **推送 key AES-256-GCM 加密**：入库加密、读取解密，接口返回脱敏（仅名称/是否默认），杜绝 key 泄露。
- **Bark 代理统一 JSON POST**：兼容性最佳，超时 10s，失败记录 response 与 error，返回差异化错误码（403/423/502）。
- **统一响应与异常映射**：全局拦截器包裹成功响应，异常过滤器将领域错误映射为规范 code/message，便于前端国际化。

### 性能与可靠性

- 限速与封禁为高频热路径，置于中间件层（Ban 最先、RateLimit 次之），使用 Redis Pipeline 降低 RTT。
- 推送历史按 sender_id/created_at 建索引，分页用游标/offset 配合覆盖索引避免深翻页。
- 代理推送为网络 I/O 瓶颈，设置 10s 超时与熔断，异步写 history 不阻塞返回。
- 好友列表查询过滤紧急安全模式好友；friends 表 `(user_id,friend_id)` 唯一索引防止重复。

## 实现要点（防回归）

- 复用 NestJS 内置 `ValidationPipe` 做全局入参校验；敏感接口（改密/安全模式）要求 `confirmed:true` 二次确认。
- 日志复用统一 logger，限速/代理错误记录关键字段但不打印明文 key 与用户隐私；代理失败打印 detail 供开发排查。
- 保持向后兼容：新增字段使用可选/默认值；内置用户组 `is_system=1` 不可删；封禁逻辑同时处理 username 状态与 IP 中间件校验。
- 环境变量驱动密钥与连接串，避免硬编码；Docker 内健康检查 `/health` 仅做依赖探活。

## 架构设计

### 系统架构

前端（Vue Router 守卫鉴权）→ Nginx 托管静态 + 反向代理 `/api` → NestJS（中间件：Ban→RateLimit→JWT→Roles）→ 领域 Service → TypeORM/MySQL、ioredis、Bark 代理（axios）。后台管理复用同一 API，仅受 RolesGuard(admin) 保护。

```mermaid
flowchart LR
  A[Vue3 前端] -->|HTTPS /api/v1| B[Nginx]
  B --> C[NestJS 网关层]
  C --> D[Ban 中间件]
  D --> E[RateLimit 中间件 Redis]
  E --> F[JWT 守卫]
  F --> G[Roles 守卫]
  G --> H[领域模块 Auth/Users/Groups/PushServers/Friends/Push/Admin]
  H --> I[(MySQL 8.0)]
  H --> J[(Redis: 限速/RefreshToken/Ban)]
  H --> K[Bark 服务器 代理 JSON POST]
```

## 目录结构

```
## 后端 (src/)
src/
  main.ts                         # [NEW] 启动入口，挂载全局管道/拦截器/过滤器/中间件，CORS 白名单，/health
  app.module.ts                   # [NEW] 根模块，聚合所有子模块与 TypeOrm/Redis 配置
  config/
    configuration.ts              # [NEW] 环境变量配置（DB/Redis/JWT/AES 密钥）
    validation.ts                 # [NEW] 启动环境变量校验
  common/
    filters/response.filter.ts    # [NEW] 统一成功响应 {code,message,data}
    filters/http-exception.filter.ts # [NEW] 异常→规范错误码映射
    guards/jwt-auth.guard.ts      # [NEW] Passport JWT 守卫
    guards/roles.guard.ts         # [NEW] 管理员角色守卫
    decorators/roles.decorator.ts # [NEW] @Roles('admin')
    decorators/current-user.decorator.ts # [NEW] 注入当前用户
    crypto/aes.service.ts         # [NEW] 推送 key AES-256-GCM 加解密
    redis/redis.module.ts         # [NEW] ioredis 模块
    rate-limit/rate-limit.guard.ts # [NEW] 基于用户组滑动窗口限速，超限 429
    rate-limit/sliding-window.service.ts # [NEW] Redis 滑动窗口计数
    bans/ban.middleware.ts        # [NEW] IP/用户名封禁校验，命中返回 403
  auth/
    auth.module.ts                # [NEW]
    auth.controller.ts            # [NEW] login/register/refresh/logout/logout-all
    auth.service.ts               # [NEW] 凭据校验、令牌发放、Refresh 管理
    jwt.strategy.ts               # [NEW] JWT 策略
    refresh-token.service.ts      # [NEW] Redis 存储 jti，支持轮换/失效
    dto/*.dto.ts                  # [NEW] 登录/注册/刷新 DTO
  users/
    users.module.ts               # [NEW]
    users.controller.ts           # [NEW] profile/改密/个人设置
    users.service.ts              # [NEW] 用户读写、状态/安全模式/拒绝推送
    entities/user.entity.ts       # [NEW] 对应 users 表
    dto/*.dto.ts                  # [NEW]
  user-groups/
    groups.module.ts              # [NEW] 用户组 CRUD（管理员）
    groups.service.ts entities/user-group.entity.ts
  push-servers/
    push-servers.module.ts        # [NEW] 服务器 CRUD（脱敏返回）
    push-servers.service.ts entities/push-server.entity.ts
  friends/
    friends.module.ts             # [NEW] 好友申请/审核/列表/备注/删除
    friends.service.ts
    entities/friend.entity.ts entities/friend-request.entity.ts
  push/
    push.module.ts                # [NEW] /push 代理 + history
    push.controller.ts push.service.ts
    bark-proxy.service.ts         # [NEW] 构建并发送 Bark 请求，超时10s
    entities/push-history.entity.ts
  bans/
    bans.module.ts bans.service.ts entities/ban.entity.ts
  admin/
    admin.module.ts               # [NEW] 仪表盘/用户/消息/好友请求管理
    admin.controller.ts admin.service.ts dashboard.service.ts
  audit/
    audit.module.ts entities/audit-log.entity.ts # [NEW] 关键操作审计
  health/health.controller.ts     # [NEW] /health 依赖探活

## 前端 (web/)
web/
  index.html vite.config.ts       # [NEW] Vite 配置，代理 /api 到后端
  src/
    main.ts App.vue               # [NEW] 挂载 Pinia/Router/Element Plus
    router/index.ts               # [NEW] 路由与鉴权守卫（auth/admin）
    api/request.ts                # [NEW] Axios 实例，统一解包、401 刷新、错误提示
    api/{auth,user,friends,push,admin}.ts # [NEW] 接口封装
    stores/{auth,user,friends,push}.ts   # [NEW] Pinia 状态
    layouts/AdminLayout.vue DefaultLayout.vue # [NEW] 顶栏+侧边栏布局
    views/Login.vue Register.vue MainPush.vue Profile.vue Friends.vue History.vue
    views/admin/{Dashboard,Users,Groups,Messages}.vue
    components/{PushForm,AdvancedParamsPanel,ServerSelect,FriendList,HistoryTable,UserTable}.vue
```

## 关键代码结构

```typescript
// 统一响应封装
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

// 用户组速率限制配置（用于滑动窗口）
export interface RateLimitConfig {
  rps: number; // -1 不限
  rpm: number;
  rph: number;
  rpd: number;
}

// Bark 代理请求（合并高级参数，markdown 优先）
export interface BarkPushPayload {
  baseUrl: string;
  pushKey: string;
  title?: string;
  subtitle?: string;
  body?: string;
  markdown?: string;
  advanced: Record<string, unknown>;
}
```

## 设计风格

采用现代企业管理后台（Enterprise Admin Console）风格：浅色主题、干净留白、卡片化分区、蓝色主调搭配微妙渐变与轻投影，交互具备 hover 高亮与微动效。Web 端使用左侧侧边栏 + 顶部导航（替代移动端底栏），布局清晰专业。设计语言与 Element Plus/tdesign 企业组件一致。

## 页面规划（6 屏）

### 1. 登录/注册页

- 顶栏：品牌 Logo 与系统名称居中。
- 卡片区：登录/注册 Tab 切换表单（用户名/昵称/密码/确认密码）。
- 提示区：注册成功显示“等待管理员审核”提示条。
- 错误区：登录失败按类型展示具体错误（封禁/安全模式/凭据错误）。

### 2. 主界面 - Bark 推送

- 顶栏：用户信息、登出入口。
- 左侧：好友列表（昵称+备注，紧急安全好友置灰不可选）。
- 中部：推送表单（标题/副标题/正文类型切换 txt/markdown）。
- 右侧：服务器下拉（仅名称）、高级参数可折叠面板（完整 Bark 参数）。
- 底部：提交按钮与结果提示（成功 10s 倒计时返回）。

### 3. 个人配置页

- 顶栏：导航切换。
- 推送服务器卡片：列表展示名称/默认标记，新增/编辑/删除（key 脱敏）。
- 安全区：修改密码、拒绝推送模式开关（警告弹窗）。
- 危险区：紧急安全模式按钮（强警告确认后锁定）。

### 4. 好友管理页

- 顶栏：导航。
- 搜索区：按用户名搜索并发送申请（验证信息、通过通知勾选）。
- 请求区：待处理申请列表，通过/拒绝操作。
- 列表区：好友卡片（昵称+备注），备注编辑与删除。

### 5. 消息历史页

- 顶栏：导航。
- 筛选区：状态/时间筛选。
- 表格区：分页推送历史（标题/接收方/状态/时间）。
- 分页器：每页条数可调，上一页/下一页（不足时禁用）。

### 6. 后台管理页

- 顶栏：导航。
- 侧边：后台子菜单（仪表盘/用户/用户组/消息）。
- 内容区：仪表盘指标卡、用户表格（搜索/筛选/封禁/重置/强制登出）、用户组速率配置、消息审计与一键封禁。