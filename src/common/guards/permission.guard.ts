import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { PERMS_KEY } from '../decorators/perms.decorator'
import { BusinessException } from '../exception/business.exception'
import { AuthUser } from '../types/auth-user'

/**
 * 细粒度权限守卫：依据当前用户所属用户组的权限策略判定是否放行。
 * 判定顺序：
 *   1. 无 @Perms 标注的接口直接放行（不受用户组权限约束）；
 *   2. 管理员（roles 含 'admin'）始终放行；
 *   3. 若任一所需权限码被显式标记为 'deny' -> 403；
 *   4. 若任一所需权限码被显式标记为 'allow' -> 放行；
 *   5. 否则采用用户组 defaultEffect（allow/deny）决定。
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMS_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!required || required.length === 0) return true

    const user = context.switchToHttp().getRequest().user as AuthUser
    if (!user) return true // 未登录交由 JwtAuthGuard / RolesGuard 处理

    if (user.roles?.includes('admin')) return true

    const perms = user.permissions || {}
    if (required.some((c) => perms[c] === 'deny')) {
      throw new BusinessException(403, '权限不足，当前用户组禁止访问该接口')
    }
    if (required.some((c) => perms[c] === 'allow')) return true

    const def = user.defaultEffect || 'allow'
    if (def === 'deny') {
      throw new BusinessException(403, '权限不足，当前用户组默认禁止访问该接口')
    }
    return true
  }
}
