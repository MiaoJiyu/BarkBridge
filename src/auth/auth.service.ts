import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { DataSource } from 'typeorm'
import * as crypto from 'crypto'
import * as bcrypt from 'bcryptjs'
import { UsersService } from '../users/users.service'
import { User, UserStatus } from '../users/entities/user.entity'
import { Ban, BanType } from '../bans/entities/ban.entity'
import { RefreshTokenService } from './refresh-token.service'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'
import { JwtPayload } from './jwt.strategy'

function parseDurationToSeconds(value: string | number): number {
  if (typeof value === 'number') return value
  const match = value.match(/^(\d+)\s*(s|m|h|d)?$/)
  if (!match) return 0
  const n = parseInt(match[1], 10)
  const unit = match[2] || 's'
  const mult: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 }
  return n * mult[unit]
}

/** 格式化为 YYYY-MM-DD HH:mm，用于向用户展示解封时间 */
function formatDateTime(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export interface TokenPair {
  token: string
  refreshToken: string
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly refreshToken: RefreshTokenService,
    private readonly dataSource: DataSource,
  ) {}

  async validateUser(username: string, password: string): Promise<User> {
    const user = await this.usersService.findByUsername(username)
    if (!user) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户名或密码错误')
    }
    if (user.isVirtual) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '虚拟用户不可登录')
    }
    if (user.status === UserStatus.PENDING) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '用户未审核，请联系管理员')
    }
    if (user.status === UserStatus.BANNED) {
      await this.enforceUsernameBan(user)
    }
    if (user.status === UserStatus.EMERGENCY) {
      throw new BusinessException(ErrorCode.LOCKED, '账户处于紧急安全模式，请联系管理员')
    }
    const matched = await bcrypt.compare(password, user.passwordHash)
    if (!matched) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户名或密码错误')
    }
    return user
  }

  /**
   * 校验用户名封禁：
   * - 若封禁记录已到期（或记录不存在），自动解封并放行；
   * - 否则抛出包含封禁原因与解封时间的异常。
   * 注意：入参 user 的 status 会在自动解封时被就地更新为 NORMAL。
   */
  private async enforceUsernameBan(user: User): Promise<void> {
    const banRepo = this.dataSource.getRepository(Ban)
    const ban = await banRepo.findOne({
      where: { type: BanType.USERNAME, target: user.username },
      order: { createdAt: 'DESC' },
    })
    const now = Date.now()
    const expired = !ban || (!!ban.expiresAt && new Date(ban.expiresAt).getTime() <= now)

    if (expired) {
      // 封禁到期：自动解封，删除封禁记录并恢复为正常状态
      if (ban) await banRepo.delete({ id: ban.id })
      await this.dataSource
        .getRepository(User)
        .update(user.id, { status: UserStatus.NORMAL })
      user.status = UserStatus.NORMAL
      return
    }

    // 仍在封禁期内：返回原因与解封时间
    const parts = ['账户已被封禁']
    if (ban!.reason) parts.push(`原因：${ban!.reason}`)
    parts.push(
      ban!.expiresAt
        ? `解封时间：${formatDateTime(new Date(ban!.expiresAt))}`
        : '（永久封禁）',
    )
    parts.push('如有疑问请联系管理员')
    throw new BusinessException(ErrorCode.FORBIDDEN, parts.join('，'))
  }

  private async issueTokens(user: User): Promise<TokenPair> {
    const roles = UsersService.getRoles(user)
    const accessPayload: JwtPayload = {
      sub: user.id,
      username: user.username,
      groupId: user.groupId,
      status: user.status,
      isVirtual: user.isVirtual,
      roles,
      type: 'access',
      ver: user.securityVersion,
    }
    const token = this.jwtService.sign(accessPayload, {
      secret: this.config.get<string>('jwt.secret')!,
      expiresIn: this.config.get<string>('jwt.accessExpire') || '15m',
    })

    const jti = crypto.randomUUID()
    const refreshPayload: JwtPayload = {
      sub: user.id,
      username: user.username,
      groupId: user.groupId,
      status: user.status,
      isVirtual: user.isVirtual,
      roles,
      type: 'refresh',
      ver: user.securityVersion,
      jti,
    }
    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.config.get<string>('jwt.secret')!,
      expiresIn: this.config.get<string>('jwt.refreshExpire') || '7d',
    })

    const ttl = parseDurationToSeconds(
      this.config.get<string>('jwt.refreshExpire') || '7d',
    )
    await this.refreshToken.store(user.id, jti, ttl)
    return { token, refreshToken }
  }

  async login(dto: LoginDto): Promise<TokenPair & { user: any }> {
    const user = await this.validateUser(dto.username, dto.password)
    const tokens = await this.issueTokens(user)
    return { ...tokens, user: this.usersService.toSafeUser(user) }
  }

  async register(dto: RegisterDto): Promise<void> {
    if (dto.password !== dto.confirmPassword) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, '两次输入的密码不一致')
    }
    // 自助注册：默认归入「待审核」用户组(id=1)，且账户处于待审核状态
    await this.usersService.create({
      username: dto.username,
      nickname: dto.nickname,
      password: dto.password,
      groupId: 1,
      status: UserStatus.PENDING,
    })
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    let payload: JwtPayload
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get<string>('jwt.secret')!,
      })
    } catch {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '刷新令牌无效或已过期')
    }
    if (payload.type !== 'refresh' || !payload.jti) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '刷新令牌无效')
    }
    const user = await this.usersService.findById(payload.sub)
    if (!user) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户不存在或已被删除')
    }
    // 令牌版本校验：强制登出/封禁/紧急模式/改密后旧刷新令牌失效
    if (payload.ver !== undefined && payload.ver !== user.securityVersion) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '登录已失效，请重新登录')
    }
    const valid = await this.refreshToken.exists(payload.sub, payload.jti)
    if (!valid) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '刷新令牌已失效，请重新登录')
    }
    await this.refreshToken.remove(payload.sub, payload.jti)
    return this.issueTokens(user)
  }

  async logout(userId: number, jti?: string): Promise<void> {
    if (jti) await this.refreshToken.remove(userId, jti)
  }

  async logoutAll(userId: number): Promise<void> {
    await this.refreshToken.removeAll(userId)
    // 使所有已签发的令牌失效（强制登出）
    await this.usersService.bumpSecurityVersion(userId)
  }

  async logoutWithToken(refreshToken?: string): Promise<void> {
    if (!refreshToken) return
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.config.get<string>('jwt.secret')!,
      })
      if (payload.type === 'refresh' && payload.jti) {
        await this.refreshToken.remove(payload.sub, payload.jti)
      }
    } catch {
      // 令牌已过期或非法，忽略
    }
  }
}
