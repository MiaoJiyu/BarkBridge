import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common'
import { RateLimitService } from './rate-limit.service'
import { BusinessException } from '../exception/business.exception'
import { AuthUser } from '../types/auth-user'

/**
 * 速率限制守卫：对登录用户按其所属用户组配额进行滑动窗口限速。
 * 未登录请求（req.user 为空）直接放行，由具体接口决定是否要求鉴权。
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(private readonly rateLimit: RateLimitService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const user = request.user as AuthUser | undefined
    if (!user) return true

    const result = await this.rateLimit.consume(user.id, user.groupId)
    if (!result.allowed) {
      throw new BusinessException(
        429,
        `请求过于频繁，请 ${result.retryAfter ?? 60} 秒后重试`,
      )
    }
    return true
  }
}
