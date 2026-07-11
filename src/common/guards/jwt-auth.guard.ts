import { Injectable, ExecutionContext } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { BusinessException } from '../exception/business.exception'
import { ErrorCode } from '../constants/errors'
import { UserStatus } from '../../users/entities/user.entity'

/**
 * JWT 鉴权守卫（全局注册）：
 * - 携带合法且有效令牌时注入 req.user，供后续 RolesGuard / 权限守卫使用；
 * - 缺失令牌时返回 null（交由公开接口自行处理，不影响登录/注册/刷新）；
 * - 令牌非法、过期、版本失效或账户处于封禁/紧急安全模式时抛出异常，
 *   由全局过滤器转换为 401/403/423，从而真正阻止越权访问与「幽灵登录」。
 *
 * 注意：/auth/refresh 通过 body 中的 refreshToken 自行校验，
 * 请求头可能携带已过期的 access token，需放行以免误拦截刷新流程。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(
    err: any,
    user: any,
    _info: any,
    context?: ExecutionContext,
  ) {
    if (context) {
      const req = context.switchToHttp().getRequest()
      if (req?.url?.includes('/auth/refresh')) {
        return user || null
      }
    }
    // 任何鉴权错误（无效/过期/版本失效/封禁/紧急模式）都直接抛出
    if (err) throw err
    if (!user) return null

    // 双重保险：即便 validate 未拦截，也拒绝异常状态账户
    if (user.status === UserStatus.BANNED) {
      throw new BusinessException(
        ErrorCode.FORBIDDEN,
        '账户已被封禁，请联系管理员',
      )
    }
    if (user.status === UserStatus.EMERGENCY) {
      throw new BusinessException(
        ErrorCode.LOCKED,
        '账户处于紧急安全模式，请联系管理员',
      )
    }
    return user
  }
}
