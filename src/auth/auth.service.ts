import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'
import * as bcrypt from 'bcryptjs'
import { UsersService } from '../users/users.service'
import { User, UserStatus } from '../users/entities/user.entity'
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
  ) {}

  async validateUser(username: string, password: string): Promise<User> {
    const user = await this.usersService.findByUsername(username)
    if (!user) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户名或密码错误')
    }
    if (user.isVirtual) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '虚拟用户不可登录')
    }
    if (user.status === UserStatus.BANNED) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '账户已被封禁，请联系管理员')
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
    await this.usersService.create({
      username: dto.username,
      nickname: dto.nickname,
      password: dto.password,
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
    const valid = await this.refreshToken.exists(payload.sub, payload.jti)
    if (!valid) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '刷新令牌已失效，请重新登录')
    }
    await this.refreshToken.remove(payload.sub, payload.jti)
    const user = await this.usersService.findById(payload.sub)
    if (!user) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '用户不存在或已被删除')
    }
    return this.issueTokens(user)
  }

  async logout(userId: number, jti?: string): Promise<void> {
    if (jti) await this.refreshToken.remove(userId, jti)
  }

  async logoutAll(userId: number): Promise<void> {
    await this.refreshToken.removeAll(userId)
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
