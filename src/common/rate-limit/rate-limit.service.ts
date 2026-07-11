import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { RedisService } from '../redis/redis.service'
import { UserGroup } from '../../user-groups/entities/user-group.entity'

interface Window {
  key: string
  limit: number
  windowMs: number
}

/**
 * 基于 Redis 滑动窗口的速率限制。
 * 用户组 rps/rpm/rph/rpd 中 -1 表示不限制，0 表示完全禁止，正整数表示配额。
 */
@Injectable()
export class RateLimitService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
  ) {}

  private async getGroup(groupId: number): Promise<UserGroup | null> {
    return this.dataSource.getRepository(UserGroup).findOne({
      where: { id: groupId },
    })
  }

  /**
   * 检查并消耗一次请求配额。
   * 返回 { allowed, retryAfter }，retryAfter 为建议重试秒数。
   */
  async consume(
    userId: number,
    groupId: number,
  ): Promise<{ allowed: boolean; retryAfter?: number }> {
    const group = await this.getGroup(groupId)
    if (!group) return { allowed: true }

    const windows: Window[] = [
      { key: `rl:${userId}:rps`, limit: group.rps, windowMs: 1000 },
      { key: `rl:${userId}:rpm`, limit: group.rpm, windowMs: 60_000 },
      { key: `rl:${userId}:rph`, limit: group.rph, windowMs: 3_600_000 },
      { key: `rl:${userId}:rpd`, limit: group.rpd, windowMs: 86_400_000 },
    ]

    const client = this.redis.getClient()
    const now = Date.now()

    for (const w of windows) {
      if (w.limit === -1) continue // 不限制
      if (w.limit <= 0) {
        return { allowed: false, retryAfter: Math.ceil(w.windowMs / 1000) }
      }
      const cut = now - w.windowMs
      await client.zremrangebyscore(w.key, 0, cut)
      const count = await client.zcard(w.key)
      if (count >= w.limit) {
        // 计算最早一条何时过期
        const oldest = await client.zrange(w.key, 0, 0, 'WITHSCORES')
        let retry = Math.ceil(w.windowMs / 1000)
        if (oldest && oldest[1]) {
          const expireAt = Number(oldest[1]) + w.windowMs
          retry = Math.max(1, Math.ceil((expireAt - now) / 1000))
        }
        return { allowed: false, retryAfter: retry }
      }
      await client.zadd(w.key, now, `${now}-${Math.random().toString(36).slice(2)}`)
      await client.expire(w.key, Math.ceil(w.windowMs / 1000) + 1)
    }

    return { allowed: true }
  }
}
