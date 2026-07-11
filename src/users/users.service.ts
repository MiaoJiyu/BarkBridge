import {
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, In } from 'typeorm'
import * as bcrypt from 'bcryptjs'
import { User, UserStatus } from './entities/user.entity'
import { UserGroup } from '../user-groups/entities/user-group.entity'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ChangePasswordDto } from './dto/change-password.dto'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'
import { parsePermissions } from '../common/permissions/permissions'

export interface SafeUser {
  id: number
  username: string
  nickname: string
  groupId: number
  roles: string[]
  group?: Partial<UserGroup>
  status: number
  rejectPush: number
  isVirtual: number
  note?: string
  createdAt: Date
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroup)
    private readonly groupRepo: Repository<UserGroup>,
  ) {}

  /** 由用户组推导角色：系统管理员组 -> ['admin'] */
  static getRoles(user: Pick<User, 'groupId'>): string[] {
    return user.groupId === 3 ? ['admin'] : []
  }

  async create(dto: CreateUserDto): Promise<User> {
    const exists = await this.userRepo.findOne({
      where: { username: dto.username },
    })
    if (exists) {
      throw new BusinessException(ErrorCode.CONFLICT, '用户名已存在')
    }
    const passwordHash = await bcrypt.hash(dto.password, 10)
    const user = this.userRepo.create({
      username: dto.username,
      nickname: dto.nickname,
      passwordHash,
      group: { id: dto.groupId ?? 1 } as any,
      isVirtual: dto.isVirtual ?? 0,
      note: dto.note,
      // 由调用方决定状态：自助注册传 PENDING，后台创建可传 NORMAL
      status: dto.status ?? UserStatus.NORMAL,
    })
    return this.userRepo.save(user)
  }

  findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { username },
      relations: ['group'],
    })
  }

  findById(id: number): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id },
      relations: ['group'],
    })
  }

  toSafeUser(user: User): SafeUser {
    const { passwordHash, group, ...rest } = user as any
    return {
      ...rest,
      roles: UsersService.getRoles(user),
      group: group
        ? {
            id: group.id,
            name: group.name,
            rps: group.rps,
            rpm: group.rpm,
            rph: group.rph,
            rpd: group.rpd,
            isSystem: group.isSystem,
            defaultEffect: (group.defaultEffect as 'allow' | 'deny') || 'allow',
            permissions: parsePermissions(group.permissions),
          }
        : undefined,
    }
  }

  async updateProfile(
    id: number,
    dto: UpdateProfileDto,
  ): Promise<SafeUser> {
    const user = await this.getOrFail(id)
    if (dto.nickname !== undefined) user.nickname = dto.nickname
    if (dto.note !== undefined) user.note = dto.note
    const saved = await this.userRepo.save(user)
    return this.toSafeUser(saved)
  }

  async changePassword(
    id: number,
    dto: ChangePasswordDto,
  ): Promise<void> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, '两次输入的新密码不一致')
    }
    const user = await this.getOrFail(id)
    const ok = await bcrypt.compare(dto.oldPassword, user.passwordHash)
    if (!ok) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED, '原密码错误')
    }
    user.passwordHash = await bcrypt.hash(dto.newPassword, 10)
    await this.userRepo.save(user)
  }

  async setRejectPush(id: number, enable: boolean): Promise<SafeUser> {
    const user = await this.getOrFail(id)
    user.rejectPush = enable ? 1 : 0
    return this.toSafeUser(await this.userRepo.save(user))
  }

  async setEmergencyMode(id: number, enable: boolean): Promise<SafeUser> {
    const user = await this.getOrFail(id)
    user.status = enable ? UserStatus.EMERGENCY : UserStatus.NORMAL
    const saved = await this.userRepo.save(user)
    // 锁定/解锁账户后，使旧令牌失效
    await this.bumpSecurityVersion(id)
    return this.toSafeUser(saved)
  }

  async setStatus(id: number, status: number): Promise<SafeUser> {
    const user = await this.getOrFail(id)
    user.status = status
    const saved = await this.userRepo.save(user)
    // 状态变更（封禁/解封等）后，使旧令牌失效
    await this.bumpSecurityVersion(id)
    return this.toSafeUser(saved)
  }

  /** 自增安全版本号，使该用户所有已签发的令牌失效 */
  async bumpSecurityVersion(id: number): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id } })
    if (!user) return
    user.securityVersion = (user.securityVersion || 0) + 1
    await this.userRepo.save(user)
  }

  async resetPassword(id: number, newPassword: string): Promise<void> {
    const user = await this.getOrFail(id)
    user.passwordHash = await bcrypt.hash(newPassword, 10)
    await this.userRepo.save(user)
  }

  private async getOrFail(id: number): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['group'] })
    if (!user) throw new NotFoundException('用户不存在')
    return user
  }

  /** 按用户名模糊搜索（排除虚拟用户与自身），供好友搜索使用 */
  searchLike(term: string, excludeId: number): Promise<User[]> {
    return this.userRepo
      .createQueryBuilder('u')
      .where('u.username LIKE :like', { like: `%${term}%` })
      .andWhere('u.id != :self', { self: excludeId })
      .andWhere('u.is_virtual = 0')
      .limit(10)
      .getMany()
  }

  findByIds(ids: number[]): Promise<User[]> {
    if (!ids.length) return Promise.resolve([])
    return this.userRepo.find({ where: { id: In(ids) } })
  }
}
