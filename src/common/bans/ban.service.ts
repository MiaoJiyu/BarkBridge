import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { RedisService } from '../redis/redis.service'
import { Ban } from '../../bans/entities/ban.entity'

/**
 * 封禁查询服务，IP 封禁结果缓存于 Redis 以降低高频校验开销。
 */
@Injectable()
export class BanService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
  ) {}

  async isIpBanned(ip: string): Promise<boolean> {
    if (!ip) return false
    const cacheKey = `ban:ip:${ip}`
    const cached = await this.redis.get(cacheKey)
    if (cached === '1') return true
    if (cached === '0') return false

    const now = new Date()
    const ban = await this.dataSource
      .getRepository(Ban)
      .createQueryBuilder('b')
      .where('b.type = :type', { type: 'ip' })
      .andWhere('b.target = :ip', { ip })
      .andWhere('b.expires_at IS NULL OR b.expires_at > :now', { now })
      .getOne()

    if (ban) {
      const ttl = ban.expiresAt
        ? Math.max(10, Math.ceil((ban.expiresAt.getTime() - Date.now()) / 1000))
        : 60
      await this.redis.set(cacheKey, '1', ttl)
      return true
    }
    await this.redis.set(cacheKey, '0', 60)
    return false
  }

  /** 失效某 IP 的封禁缓存（解封时调用） */
  async clearIpCache(ip: string): Promise<void> {
    if (ip) await this.redis.del(`ban:ip:${ip}`)
  }
}
