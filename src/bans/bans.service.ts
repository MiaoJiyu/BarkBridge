import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Ban, BanType } from './entities/ban.entity'
import { User, UserStatus } from '../users/entities/user.entity'
import { UsersService } from '../users/users.service'
import { AuthService } from '../auth/auth.service'
import { BanService } from '../common/bans/ban.service'

@Injectable()
export class BansService {
  constructor(
    @InjectRepository(Ban)
    private readonly banRepo: Repository<Ban>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly banCache: BanService,
  ) {}

  list(): Promise<Ban[]> {
    return this.banRepo.find({ order: { createdAt: 'DESC' } })
  }

  async ban(
    userId: number,
    dto: { type: string; reason?: string; expiresAt?: string; target?: string },
    operatorId: number,
  ) {
    const user = await this.userRepo.findOne({ where: { id: userId } })
    if (!user) throw new NotFoundException('用户不存在')
    const target = dto.target || user.username

    // 幂等：先移除同类型同目标的旧记录
    await this.banRepo.delete({ type: dto.type, target })

    const ban = this.banRepo.create()
    Object.assign(ban, {
      type: dto.type,
      target,
      reason: dto.reason,
      operatorId,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    })
    await this.banRepo.save(ban)

    if (dto.type === BanType.USERNAME) {
      user.status = UserStatus.BANNED
      await this.userRepo.save(user)
      // 封禁后强制登出全部设备
      await this.authService.logoutAll(userId)
    } else {
      await this.banCache.clearIpCache(target)
    }
    return { message: '已封禁' }
  }

  async unban(userId: number) {
    const user = await this.userRepo.findOne({ where: { id: userId } })
    if (!user) throw new NotFoundException('用户不存在')
    await this.banRepo.delete({ type: BanType.USERNAME, target: user.username })
    user.status = UserStatus.NORMAL
    await this.userRepo.save(user)
    // 解封后同样使旧令牌失效（用户需重新登录）
    await this.usersService.bumpSecurityVersion(userId)
    return { message: '已解封' }
  }

  async unbanIp(ip: string) {
    await this.banRepo.delete({ type: BanType.IP, target: ip })
    await this.banCache.clearIpCache(ip)
    return { message: '已解封' }
  }
}
