export interface AuthUser {
  id: number
  username: string
  groupId: number
  status: number
  isVirtual: number
  /** 角色标识，系统管理员为 'admin' */
  roles?: string[]
  /** 所属用户组的权限映射：code -> allow | deny */
  permissions?: Record<string, 'allow' | 'deny'>
  /** 所属用户组的默认策略：allow | deny */
  defaultEffect?: 'allow' | 'deny'
}
