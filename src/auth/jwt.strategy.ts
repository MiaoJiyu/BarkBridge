import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'
import { UsersService } from '../users/users.service'
import { UserStatus } from '../users/entities/user.entity'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'
import { parsePermissions } from '../common/permissions/permissions'

export interface JwtPayload {
  sub: number
  username: string
  groupId: number
  status: number
  isVirtual: number
  roles: string[]
  type: 'access' | 'refresh'
  /** 安全版本号，与用户 securityVersion 比对，不一致即视为令牌失效 */
  ver?: number
  jti?: string
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret'),
    })
  }

  async validate(payload: JwtPayload) {
    if (payload.type !== 'access') {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '无效的访问令牌')
    }
    const user = await this.usersService.findById(payload.sub)
    if (!user) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户不存在或已被删除')
    }
    if (user.isVirtual) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '虚拟用户不可登录')
    }
    // 令牌版本校验：强制登出/封禁/紧急模式/改密会使旧令牌失效
    if (payload.ver !== undefined && payload.ver !== user.securityVersion) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '登录已失效，请重新登录')
    }
    if (user.status === UserStatus.PENDING) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '用户未审核，请联系管理员')
    }
    if (user.status === UserStatus.BANNED) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '账户已被封禁，请联系管理员')
    }
    if (user.status === UserStatus.EMERGENCY) {
      throw new BusinessException(ErrorCode.LOCKED, '账户处于紧急安全模式，请联系管理员')
    }
    return {
      id: user.id,
      username: user.username,
      groupId: user.groupId,
      status: user.status,
      isVirtual: user.isVirtual,
      roles: UsersService.getRoles(user),
      permissions: parsePermissions(user.group?.permissions),
      defaultEffect: (user.group?.defaultEffect as 'allow' | 'deny') || 'allow',
    }
  }
}
