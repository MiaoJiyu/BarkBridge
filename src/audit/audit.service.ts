import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { AuditLog } from './entities/audit-log.entity'
import { ApiLog } from './entities/api-log.entity'
import { appendLog, devLog } from '../common/logger'

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
    @InjectRepository(ApiLog)
    private readonly apiRepo: Repository<ApiLog>,
  ) {}

  async log(
    action: string,
    opts: { userId?: number; detail?: string; ip?: string } = {},
  ): Promise<void> {
    try {
      await this.repo.save(
        this.repo.create({
          action,
          userId: opts.userId,
          detail: opts.detail,
          ip: opts.ip,
        }),
      )
    } catch {
      // 审计写入失败不应影响主流程
    }
    appendLog('audit', {
      time: new Date().toISOString(),
      action,
      userId: opts.userId,
      detail: opts.detail,
      ip: opts.ip,
    })
    devLog(
      `[audit] ${action} uid=${opts.userId ?? '-'} ip=${opts.ip ?? '-'} detail=${opts.detail ?? '-'}`,
      '\x1b[35m',
    )
  }

  async findAll(
    page = 1,
    size = 20,
  ): Promise<{ list: AuditLog[]; total: number; page: number; size: number }> {
    const [list, total] = await this.repo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (Math.max(1, page) - 1) * size,
      take: size,
    })
    return { list, total, page: Math.max(1, page), size }
  }

  /** 记录一次 API 访问 */
  async logApi(log: {
    userId?: number
    method: string
    path: string
    status: number
    latency: number
    ip?: string
    userAgent?: string
    action?: string
  }): Promise<void> {
    try {
      await this.apiRepo.save(this.apiRepo.create(log))
    } catch {
      // 日志写入失败不影响主流程
    }
  }

  /** 分页查询 API 访问日志，支持多维筛选 */
  async findApiLogs(f: {
    page?: number
    size?: number
    userId?: number
    method?: string
    status?: number
    path?: string
    from?: string
    to?: string
  }): Promise<{
    list: ApiLog[]
    total: number
    page: number
    size: number
  }> {
    const qb = this.apiRepo.createQueryBuilder('l')
    if (f.userId) qb.andWhere('l.userId = :uid', { uid: f.userId })
    if (f.method) qb.andWhere('l.method = :m', { m: f.method })
    if (f.status) qb.andWhere('l.status = :s', { s: f.status })
    if (f.path) qb.andWhere('l.path LIKE :p', { p: `%${f.path}%` })
    if (f.from) qb.andWhere('l.createdAt >= :from', { from: f.from })
    if (f.to) qb.andWhere('l.createdAt <= :to', { to: f.to })
    qb.orderBy('l.createdAt', 'DESC')
    const page = Math.max(1, f.page || 1)
    const size = Math.max(1, Math.min(200, f.size || 20))
    const [list, total] = await qb
      .skip((page - 1) * size)
      .take(size)
      .getManyAndCount()
    return { list, total, page, size }
  }
}
