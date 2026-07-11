import { Injectable, Inject, forwardRef } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, In } from 'typeorm'
import { PushHistory, PushStatus } from './entities/push-history.entity'
import { UsersService } from '../users/users.service'
import { UserStatus } from '../users/entities/user.entity'
import { FriendsService } from '../friends/friends.service'
import { PushServersService } from '../push-servers/push-servers.service'
import { BarkProxyService } from './bark-proxy.service'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'
import { PushDto } from './dto/push.dto'

@Injectable()
export class PushService {
  constructor(
    @InjectRepository(PushHistory)
    private readonly historyRepo: Repository<PushHistory>,
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => FriendsService))
    private readonly friendsService: FriendsService,
    private readonly pushServers: PushServersService,
    private readonly proxy: BarkProxyService,
  ) {}

  async push(senderId: number, dto: PushDto) {
    const sender = await this.usersService.findById(senderId)
    if (!sender) {
      throw new BusinessException(ErrorCode.NOT_FOUND, '发送方不存在')
    }
    if (sender.status === UserStatus.BANNED) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '账户已被封禁')
    }
    if (sender.status === UserStatus.EMERGENCY) {
      throw new BusinessException(ErrorCode.LOCKED, '账户处于紧急安全模式')
    }
    if (sender.status === UserStatus.PENDING) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '账户审核中，暂不可推送')
    }

    const receiver = await this.usersService.findById(dto.receiverId)
    if (!receiver || receiver.isVirtual) {
      throw new BusinessException(ErrorCode.NOT_FOUND, '接收方不存在')
    }
    if (receiver.status === UserStatus.EMERGENCY) {
      throw new BusinessException(ErrorCode.LOCKED, '对方处于紧急安全模式，无法推送')
    }
    if (receiver.rejectPush) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '对方开启了拒绝推送模式')
    }

    const friend = await this.friendsService.areFriends(
      senderId,
      dto.receiverId,
    )
    if (!friend) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '对方不是你的好友')
    }

    const server = await this.pushServers.getOwned(
      dto.receiverId,
      dto.serverId,
    )
    if (!server) {
      throw new BusinessException(ErrorCode.NOT_FOUND, '推送服务器不存在')
    }

    const contentType = dto.contentType || 'txt'
    // 自动在内容前附加发送者用户名，便于接收方识别来源
    const rawContent = dto.body || ''
    const content = rawContent ? `${sender.username}\n${rawContent}` : sender.username
    const sendBody = contentType === 'txt' ? content : undefined
    const sendMarkdown = contentType === 'markdown' ? content : undefined
    const result = await this.proxy.send({
      baseUrl: server.baseUrl,
      pushKey: server.pushKey,
      title: dto.title,
      subtitle: dto.subtitle,
      body: sendBody,
      markdown: sendMarkdown,
      advanced: dto.advanced || {},
    })

    const isSuccess = result.code >= 200 && result.code < 300
    const history = this.historyRepo.create({
      senderId,
      receiverId: dto.receiverId,
      serverId: server.id,
      title: dto.title,
      subtitle: dto.subtitle,
      body: sendBody,
      markdown: sendMarkdown,
      contentType,
      advancedParams: dto.advanced ?? undefined,
      responseCode: result.code || undefined,
      responseBody: this.truncate(JSON.stringify(result.body), 2000),
      status: isSuccess ? PushStatus.SUCCESS : PushStatus.FAILED,
    }) as PushHistory
    const saved = await this.historyRepo.save(history)

    if (!isSuccess) {
      console.error(
        `[Push] 推送失败 sender=${senderId} receiver=${dto.receiverId} code=${result.code}`,
        result.body,
      )
      throw new BusinessException(
        ErrorCode.BAD_GATEWAY,
        typeof result.body === 'string'
          ? result.body
          : JSON.stringify(result.body),
      )
    }

    return { message: '推送成功', historyId: saved.id }
  }

  /** 内部通知（好友通过等），失败静默 */
  async notifyUser(
    userId: number,
    title: string,
    body: string,
  ): Promise<void> {
    const server = await this.pushServers.getDefault(userId)
    if (!server) return
    await this.proxy.send({
      baseUrl: server.baseUrl,
      pushKey: server.pushKey,
      title,
      body,
      advanced: {},
    })
  }

  async getHistory(
    senderId: number,
    page = 1,
    size = 10,
  ): Promise<{ list: PushHistory[]; total: number; page: number; size: number }> {
    const [list, total] = await this.historyRepo.findAndCount({
      where: { senderId },
      order: { createdAt: 'DESC' },
      skip: (Math.max(1, page) - 1) * size,
      take: size,
    })
    return { list, total, page: Math.max(1, page), size }
  }

  async getHistoryDetail(
    senderId: number,
    id: number,
  ): Promise<PushHistory> {
    const row = await this.historyRepo.findOne({
      where: { id, senderId },
    })
    if (!row) {
      throw new BusinessException(ErrorCode.NOT_FOUND, '推送记录不存在')
    }
    return row
  }

  async adminFind(
    filter: { senderId?: number; receiverId?: number; status?: string },
    page = 1,
    size = 10,
  ): Promise<{ list: PushHistory[]; total: number; page: number; size: number }> {
    const where: any = {}
    if (filter.senderId) where.senderId = filter.senderId
    if (filter.receiverId) where.receiverId = filter.receiverId
    if (filter.status) where.status = filter.status
    const [list, total] = await this.historyRepo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (Math.max(1, page) - 1) * size,
      take: size,
    })
    return { list, total, page: Math.max(1, page), size }
  }

  private truncate(s: string | undefined, n: number): string | undefined {
    if (!s) return s
    return s.length > n ? s.slice(0, n) : s
  }
}
