import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { ROLES_KEY } from '../decorators/roles.decorator'
import { BusinessException } from '../exception/business.exception'
import { AuthUser } from '../types/auth-user'

/**
 * 角色守卫：结合 @Roles() 元数据校验当前用户角色。
 * 系统管理员（roles 含 'admin'）始终放行。
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    )
    if (!requiredRoles || requiredRoles.length === 0) return true

    const user = context.switchToHttp().getRequest().user as AuthUser
    if (!user) throw new BusinessException(401, '未登录或登录已过期')

    const roles = user.roles || []
    if (roles.includes('admin')) return true

    const ok = requiredRoles.some((r) => roles.includes(r))
    if (!ok) throw new BusinessException(403, '权限不足，需要管理员权限')
    return true
  }
}
