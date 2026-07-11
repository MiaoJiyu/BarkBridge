import { Injectable } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'

/**
 * JWT 鉴权守卫（全局注册为“宽松”模式）：
 * - 携带合法令牌时注入 req.user，供后续 RolesGuard / RateLimitGuard 使用；
 * - 缺失或非法令牌时不抛错（返回 null），交由各控制器上的
 *   @UseGuards(JwtAuthGuard) 再次校验并抛出 401，从而公开接口（登录/注册）不受影响。
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, _info: any) {
    if (err || !user) return null
    return user
  }
}
