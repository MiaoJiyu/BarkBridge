import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, Like } from 'typeorm'
import { User, UserStatus } from '../users/entities/user.entity'
import { PushServer } from '../push-servers/entities/push-server.entity'
import { PushHistory } from '../push/entities/push-history.entity'
import { Ban } from '../bans/entities/ban.entity'
import { UsersService } from '../users/users.service'
import { FriendsService } from '../friends/friends.service'
import { PushService } from '../push/push.service'
import { PushServersService } from '../push-servers/push-servers.service'
import { BansService } from '../bans/bans.service'
import { AuditService } from '../audit/audit.service'
import { AuthService } from '../auth/auth.service'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'
import { CreateUserDto } from '../users/dto/create-user.dto'
import {
  AdminUpdateUserDto,
  AdminHistoryQueryDto,
  AdminUserQueryDto,
} from './dto/admin.dto'
import { BanDto } from '../bans/dto/ban.dto'

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(PushServer)
    private readonly serverRepo: Repository<PushServer>,
    @InjectRepository(PushHistory)
    private readonly historyRepo: Repository<PushHistory>,
    @InjectRepository(Ban)
    private readonly banRepo: Repository<Ban>,
    private readonly usersService: UsersService,
    private readonly friendsService: FriendsService,
    private readonly pushService: PushService,
    private readonly pushServers: PushServersService,
    private readonly bansService: BansService,
    private readonly audit: AuditService,
    private readonly authService: AuthService,
  ) {}

  // ---------------- 仪表盘 ----------------
  async dashboard() {
    const totalUsers = await this.userRepo.count()
    const pendingReviews = await this.userRepo.count({
      where: { status: UserStatus.PENDING },
    })
    const totalPushes = await this.historyRepo.count()
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const todayPushes = await this.historyRepo
      .createQueryBuilder('h')
      .where('h.createdAt >= :start', { start })
      .getCount()
    const now = new Date()
    const activeBans = await this.banRepo
      .createQueryBuilder('b')
      .where('b.expires_at IS NULL OR b.expires_at > :now', { now })
      .getCount()

    return {
      totalUsers,
      pendingReviews,
      totalPushes,
      todayPushes,
      activeBans,
    }
  }

  // ---------------- 用户管理 ----------------
  async listUsers(query: AdminUserQueryDto) {
    const where: any = {}
    if (query.search) where.username = Like(`%${query.search}%`)
    if (query.status !== undefined) where.status = query.status
    if (query.groupId !== undefined) where.group = { id: query.groupId }

    const page = query.page || 1
    const size = query.size || 10
    const [users, total] = await this.userRepo.findAndCount({
      where,
      relations: ['group'],
      order: { id: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    })
    return {
      list: users.map((u) => this.usersService.toSafeUser(u)),
      total,
      page,
      size,
    }
  }

  async userDetail(id: number) {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['group'],
    })
    if (!user) throw new NotFoundException('用户不存在')
    const servers = await this.pushServers.listDecrypted(id)
    const friends = await this.friendsService.listFriends(id)
    return {
      user: this.usersService.toSafeUser(user),
      servers,
      friends,
    }
  }

  async updateUser(
    id: number,
    dto: AdminUpdateUserDto,
    ip?: string,
  ) {
    const user = await this.userRepo.findOne({ where: { id } })
    if (!user) throw new NotFoundException('用户不存在')
    if (dto.nickname !== undefined) user.nickname = dto.nickname
    if (dto.groupId !== undefined) (user as any).group = { id: dto.groupId }
    if (dto.status !== undefined) user.status = dto.status
    if (dto.rejectPush !== undefined) user.rejectPush = dto.rejectPush
    if (dto.isVirtual !== undefined) user.isVirtual = dto.isVirtual
    if (dto.note !== undefined) user.note = dto.note
    const saved = await this.userRepo.save(user)
    if (dto.status !== undefined) {
      // 状态变更（封禁/解封等）后，使旧令牌失效
      await this.usersService.bumpSecurityVersion(id)
    }
    await this.audit.log('admin_update_user', {
      userId: id,
      detail: JSON.stringify(dto),
      ip,
    })
    return this.usersService.toSafeUser(saved)
  }

  async createUser(dto: CreateUserDto, ip?: string) {
    const user = await this.usersService.create(dto)
    await this.audit.log('admin_create_user', {
      userId: user.id,
      detail: `username=${user.username} virtual=${user.isVirtual}`,
      ip,
    })
    return this.usersService.toSafeUser(user)
  }

  async resetPassword(id: number, newPassword: string, ip?: string) {
    await this.usersService.resetPassword(id, newPassword)
    await this.authService.logoutAll(id)
    await this.audit.log('admin_reset_password', { userId: id, ip })
    return { message: '密码已重置并强制登出' }
  }

  async forceLogout(id: number, ip?: string) {
    await this.authService.logoutAll(id)
    await this.audit.log('admin_force_logout', { userId: id, ip })
    return { message: '已强制登出' }
  }

  async banUser(
    id: number,
    dto: BanDto,
    operatorId: number,
    ip?: string,
  ) {
    const result = await this.bansService.ban(id, dto, operatorId)
    await this.audit.log('admin_ban', {
      userId: id,
      detail: JSON.stringify(dto),
      ip,
    })
    return result
  }

  async unbanUser(id: number, ip?: string) {
    const result = await this.bansService.unban(id)
    await this.audit.log('admin_unban', { userId: id, ip })
    return result
  }

  // ---------------- 好友强制管理 ----------------
  async userFriends(id: number) {
    return this.friendsService.listFriends(id)
  }

  async addFriend(id: number, friendId: number, ip?: string) {
    const result = await this.friendsService.forceAddFriend(id, friendId)
    await this.audit.log('admin_add_friend', {
      userId: id,
      detail: `friendId=${friendId}`,
      ip,
    })
    return result
  }

  async removeFriend(id: number, friendId: number, ip?: string) {
    const result = await this.friendsService.forceRemoveFriend(id, friendId)
    await this.audit.log('admin_remove_friend', {
      userId: id,
      detail: `friendId=${friendId}`,
      ip,
    })
    return result
  }

  // ---------------- 好友申请 ----------------
  listFriendRequests() {
    return this.friendsService.adminListRequests()
  }

  async forceAccept(requestId: number, ip?: string) {
    const result = await this.friendsService.adminAccept(requestId)
    await this.audit.log('admin_force_accept', {
      detail: `requestId=${requestId}`,
      ip,
    })
    return result
  }

  async forceReject(requestId: number, ip?: string) {
    const result = await this.friendsService.adminReject(requestId)
    await this.audit.log('admin_force_reject', {
      detail: `requestId=${requestId}`,
      ip,
    })
    return result
  }

  // ---------------- 消息管理 ----------------
  pushHistory(query: AdminHistoryQueryDto) {
    return this.pushService.adminFind(
      {
        senderId: query.senderId,
        receiverId: query.receiverId,
        status: query.status,
      },
      query.page || 1,
      query.size || 10,
    )
  }

  async banUserFromHistory(
    historyId: number,
    dto: BanDto,
    operatorId: number,
    ip?: string,
  ) {
    const history = await this.historyRepo.findOne({
      where: { id: historyId },
    })
    if (!history) throw new NotFoundException('推送记录不存在')
    const result = await this.bansService.ban(history.senderId, dto, operatorId)
    await this.audit.log('admin_ban_from_history', {
      userId: history.senderId,
      detail: `historyId=${historyId}`,
      ip,
    })
    return result
  }

  listBans() {
    return this.bansService.list()
  }
}
