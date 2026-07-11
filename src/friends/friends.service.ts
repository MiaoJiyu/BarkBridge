import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Friend } from './entities/friend.entity'
import { FriendRequest, FriendRequestStatus } from './entities/friend-request.entity'
import { UsersService } from '../users/users.service'
import { UserStatus } from '../users/entities/user.entity'
import { PushService } from '../push/push.service'
import { PushServersService } from '../push-servers/push-servers.service'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'

export interface FriendView {
  id: number
  nickname: string
  username: string
  remark?: string
  status: number
}

@Injectable()
export class FriendsService {
  constructor(
    @InjectRepository(Friend)
    private readonly friendRepo: Repository<Friend>,
    @InjectRepository(FriendRequest)
    private readonly requestRepo: Repository<FriendRequest>,
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => PushService))
    private readonly pushService: PushService,
    private readonly pushServers: PushServersService,
  ) {}

  async searchByUsername(term: string, selfId: number) {
    const users = await this.usersService.searchLike(term, selfId)
    return users.map((u) => this.usersService.toSafeUser(u))
  }

  async sendRequest(
    fromUserId: number,
    username: string,
    message?: string,
    notifyOnAccept?: boolean,
  ) {
    const target = await this.usersService.findByUsername(username)
    if (!target || target.isVirtual) {
      throw new BusinessException(ErrorCode.NOT_FOUND, '用户不存在')
    }
    if (target.id === fromUserId) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, '不能添加自己为好友')
    }
    const exists = await this.friendRepo.findOne({
      where: { userId: fromUserId, friendId: target.id },
    })
    if (exists) {
      throw new BusinessException(ErrorCode.CONFLICT, '已经是好友了')
    }
    const pending = await this.requestRepo.findOne({
      where: {
        fromUserId,
        toUserId: target.id,
        status: FriendRequestStatus.PENDING,
      },
    })
    if (pending) {
      throw new BusinessException(ErrorCode.CONFLICT, '已发送过好友申请，请等待对方处理')
    }
    const req = this.requestRepo.create({
      fromUserId,
      toUserId: target.id,
      message,
      notifyOnAccept: notifyOnAccept ? 1 : 0,
      status: FriendRequestStatus.PENDING,
    })
    return this.requestRepo.save(req)
  }

  async listRequests(toUserId: number) {
    const reqs = await this.requestRepo.find({
      where: { toUserId, status: FriendRequestStatus.PENDING },
      order: { createdAt: 'DESC' },
    })
    const fromIds = reqs.map((r) => r.fromUserId)
    const users = await this.usersService.findByIds(fromIds)
    const map = new Map(users.map((u) => [u.id, u]))
    return reqs.map((r) => ({
      id: r.id,
      fromUser: map.has(r.fromUserId)
        ? this.usersService.toSafeUser(map.get(r.fromUserId)!)
        : null,
      message: r.message,
      notifyOnAccept: !!r.notifyOnAccept,
      createdAt: r.createdAt,
    }))
  }

  private async makeFriendship(a: number, b: number) {
    await this.friendRepo.save(
      this.friendRepo.create({ userId: a, friendId: b, remark: '' }),
    )
  }

  async acceptRequest(requestId: number, toUserId: number) {
    const req = await this.requestRepo.findOne({
      where: { id: requestId, toUserId, status: FriendRequestStatus.PENDING },
    })
    if (!req) throw new NotFoundException('好友申请不存在或已处理')
    req.status = FriendRequestStatus.ACCEPTED
    req.handledAt = new Date()
    await this.requestRepo.save(req)
    await this.makeFriendship(req.fromUserId, req.toUserId)
    await this.makeFriendship(req.toUserId, req.fromUserId)

    if (req.notifyOnAccept) {
      const toUser = await this.usersService.findById(toUserId)
      const toName = toUser?.nickname || '对方'
      // 通知申请人：失败不影响主流程
      this.pushService
        .notifyUser(
          req.fromUserId,
          '好友请求已通过',
          `${toName} 已通过你的好友申请`,
        )
        .catch(() => undefined)
    }
    return { message: '已通过' }
  }

  async rejectRequest(requestId: number, toUserId: number) {
    const req = await this.requestRepo.findOne({
      where: { id: requestId, toUserId, status: FriendRequestStatus.PENDING },
    })
    if (!req) throw new NotFoundException('好友申请不存在或已处理')
    req.status = FriendRequestStatus.REJECTED
    req.handledAt = new Date()
    await this.requestRepo.save(req)
    return { message: '已拒绝' }
  }

  async listFriends(userId: number): Promise<FriendView[]> {
    const rows = await this.friendRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    })
    const ids = rows.map((r) => r.friendId)
    const users = await this.usersService.findByIds(ids)
    const map = new Map(users.map((u) => [u.id, u]))
    return rows.map((r) => {
      const u = map.get(r.friendId)
      return {
        id: r.friendId,
        nickname: u?.nickname || '未知用户',
        username: u?.username || '',
        remark: r.remark,
        status: u?.status ?? UserStatus.NORMAL,
      }
    })
  }

  async updateRemark(
    userId: number,
    friendId: number,
    remark?: string,
  ) {
    const row = await this.friendRepo.findOne({
      where: { userId, friendId },
    })
    if (!row) throw new NotFoundException('好友关系不存在')
    row.remark = remark
    await this.friendRepo.save(row)
    return { message: '备注已更新' }
  }

  async removeFriend(userId: number, friendId: number) {
    await this.friendRepo.delete({ userId, friendId })
    await this.friendRepo.delete({ userId: friendId, friendId: userId })
    return { message: '已删除好友' }
  }

  /** 判断双向好友关系是否存在（任一方向均可） */
  async areFriends(a: number, b: number): Promise<boolean> {
    const row = await this.friendRepo.findOne({
      where: [
        { userId: a, friendId: b },
        { userId: b, friendId: a },
      ],
    })
    return !!row
  }

  /** 返回某好友的推送服务器名称列表（需互为好友），不含 key */
  async friendServers(me: number, friendId: number) {
    const ok = await this.areFriends(me, friendId)
    if (!ok) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '对方不是你的好友')
    }
    return this.pushServers.getServerList(friendId)
  }

  // ---------- 管理员强制操作 ----------
  async forceAddFriend(userId: number, friendId: number) {
    const a = await this.usersService.findById(userId)
    const b = await this.usersService.findById(friendId)
    if (!a || !b) throw new NotFoundException('用户不存在')
    await this.makeFriendship(userId, friendId)
    await this.makeFriendship(friendId, userId)
    return { message: '已强制添加好友' }
  }

  async forceRemoveFriend(userId: number, friendId: number) {
    await this.friendRepo.delete({ userId, friendId })
    await this.friendRepo.delete({ userId: friendId, friendId: userId })
    return { message: '已强制删除好友' }
  }

  async adminListRequests() {
    return this.requestRepo.find({
      where: { status: FriendRequestStatus.PENDING },
      order: { createdAt: 'DESC' },
    })
  }

  async adminAccept(requestId: number) {
    const req = await this.requestRepo.findOne({
      where: { id: requestId, status: FriendRequestStatus.PENDING },
    })
    if (!req) throw new NotFoundException('申请不存在或已处理')
    req.status = FriendRequestStatus.ACCEPTED
    req.handledAt = new Date()
    await this.requestRepo.save(req)
    await this.makeFriendship(req.fromUserId, req.toUserId)
    await this.makeFriendship(req.toUserId, req.fromUserId)
    return { message: '已强制通过' }
  }

  async adminReject(requestId: number) {
    const req = await this.requestRepo.findOne({
      where: { id: requestId, status: FriendRequestStatus.PENDING },
    })
    if (!req) throw new NotFoundException('申请不存在或已处理')
    req.status = FriendRequestStatus.REJECTED
    req.handledAt = new Date()
    await this.requestRepo.save(req)
    return { message: '已强制拒绝' }
  }
}
