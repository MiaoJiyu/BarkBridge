export type PermissionEffect = 'allow' | 'deny'
export type PermissionType = 'api' | 'page'

/** 单个权限定义 */
export interface PermissionDef {
  /** 权限码，全局唯一 */
  code: string
  /** 类型：api=接口权限，page=页面权限 */
  type: PermissionType
  /** 展示名称 */
  label: string
  /** 说明 */
  description?: string
  /** 仅 api 类型：HTTP 方法（* 表示不限） */
  method?: string
  /** 仅 api 类型：路由路径（用于展示与说明） */
  path?: string
}

/**
 * 全局权限注册表（单一数据源）。
 * 后端 PermissionGuard 与前端权限编辑/路由守卫共用同一套 code。
 * 接口权限通过 @Perms(code) 标注在控制器方法上；
 * 页面权限通过前端路由 meta.perm 校验。
 *
 * 覆盖所有对外接口与所有前端页面。新增接口/页面时请同步在此登记，
 * 否则无法在前端「用户组权限」面板中配置。
 */
export const PERMISSIONS: PermissionDef[] = [
  // ================ 认证相关接口 ================
  {
    code: 'api:auth:login',
    type: 'api',
    label: '登录',
    method: 'POST',
    path: '/api/v1/auth/login',
    description: '账号登录获取令牌',
  },
  {
    code: 'api:auth:register',
    type: 'api',
    label: '注册',
    method: 'POST',
    path: '/api/v1/auth/register',
    description: '新用户自助注册',
  },
  {
    code: 'api:auth:refresh',
    type: 'api',
    label: '刷新令牌',
    method: 'POST',
    path: '/api/v1/auth/refresh',
    description: '使用 RefreshToken 换取新 AccessToken',
  },
  {
    code: 'api:auth:logout',
    type: 'api',
    label: '登出',
    method: 'POST',
    path: '/api/v1/auth/logout, /logout-all',
    description: '登出当前或所有设备',
  },

  // ================ 个人中心接口 ================
  {
    code: 'api:profile:view',
    type: 'api',
    label: '查看个人资料',
    method: 'GET',
    path: '/api/v1/user/profile',
    description: '获取个人信息与用户组',
  },
  {
    code: 'api:profile:edit',
    type: 'api',
    label: '修改个人资料/密码',
    method: '*',
    path: '/api/v1/user',
    description: '修改昵称/备注/密码/拒绝推送/紧急模式',
  },

  // ================ 推送服务器接口 ================
  {
    code: 'api:push:server:manage',
    type: 'api',
    label: '管理推送服务器',
    method: '*',
    path: '/api/v1/user/push-servers',
    description: '增删改自己的推送服务器与验证',
  },

  // ================ 好友接口 ================
  {
    code: 'api:friend:manage',
    type: 'api',
    label: '管理好友',
    method: '*',
    path: '/api/v1/friends',
    description: '好友申请 / 同意 / 拒绝 / 删除 / 备注 / 查看服务器',
  },

  // ================ 推送接口 ================
  {
    code: 'api:push:send',
    type: 'api',
    label: '发送推送',
    method: 'POST',
    path: '/api/v1/push',
    description: '向好友设备推送消息',
  },
  {
    code: 'api:history:view',
    type: 'api',
    label: '查看消息历史',
    method: 'GET',
    path: '/api/v1/push/history',
    description: '查看自己或指定范围的推送历史',
  },

  // ================ 后台管理接口 ================
  {
    code: 'api:admin:dashboard',
    type: 'api',
    label: '后台仪表盘',
    method: 'GET',
    path: '/api/v1/admin/dashboard',
    description: '查看全局统计',
  },
  {
    code: 'api:admin:users',
    type: 'api',
    label: '用户管理',
    method: '*',
    path: '/api/v1/admin/users',
    description: '用户列表/详情/改信息/重置密码/强制登出/封禁/好友强制操作',
  },
  {
    code: 'api:admin:friend-requests',
    type: 'api',
    label: '好友申请审核',
    method: '*',
    path: '/api/v1/admin/friend-requests',
    description: '后台强制通过/拒绝好友申请',
  },
  {
    code: 'api:admin:messages',
    type: 'api',
    label: '消息管理',
    method: '*',
    path: '/api/v1/admin/push-history',
    description: '全站消息审计与一键封禁',
  },
  {
    code: 'api:admin:bans',
    type: 'api',
    label: '封禁管理',
    method: 'GET',
    path: '/api/v1/admin/bans',
    description: '查看封禁记录',
  },
  {
    code: 'api:admin:groups',
    type: 'api',
    label: '用户组管理',
    method: '*',
    path: '/api/v1/admin/groups',
    description: '用户组增删改与权限配置',
  },
  {
    code: 'api:admin:logs',
    type: 'api',
    label: '访问日志',
    method: 'GET',
    path: '/api/v1/admin/logs',
    description: '查询 API 访问日志',
  },

  // ================ 页面权限 ================
  { code: 'page:login', type: 'page', label: '登录页', description: '登录页面' },
  { code: 'page:register', type: 'page', label: '注册页', description: '注册页面' },
  { code: 'page:push', type: 'page', label: '推送页面', description: '前台推送页' },
  {
    code: 'page:profile',
    type: 'page',
    label: '个人设置页',
    description: '个人推送服务器与账户安全',
  },
  { code: 'page:friends', type: 'page', label: '好友管理页', description: '好友列表与申请' },
  { code: 'page:history', type: 'page', label: '消息历史页', description: '消息历史记录' },
  {
    code: 'page:admin:dashboard',
    type: 'page',
    label: '后台仪表盘',
    description: '管理员后台首页',
  },
  {
    code: 'page:admin:users',
    type: 'page',
    label: '后台用户管理',
    description: '用户列表与管理',
  },
  {
    code: 'page:admin:groups',
    type: 'page',
    label: '后台用户组',
    description: '用户组与权限配置',
  },
  {
    code: 'page:admin:messages',
    type: 'page',
    label: '后台消息管理',
    description: '全站消息审计',
  },
  { code: 'page:admin:logs', type: 'page', label: '后台日志', description: 'API 访问日志' },
]

/** 解析用户组存储的权限 JSON 字符串（容错） */
export function parsePermissions(
  json?: string | null,
): Record<string, PermissionEffect> {
  if (!json) return {}
  try {
    const obj = JSON.parse(json)
    if (obj && typeof obj === 'object') return obj as Record<string, PermissionEffect>
  } catch {
    // 忽略损坏数据
  }
  return {}
}

/** 校验是否为合法的权限码 */
export function isPermissionCode(code: string): boolean {
  return PERMISSIONS.some((p) => p.code === code)
}
