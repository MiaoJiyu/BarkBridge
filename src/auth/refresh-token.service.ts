import { Injectable } from '@nestjs/common'
import { RedisService } from '../common/redis/redis.service'

/**
 * Refresh Token 管理：以 Redis 哈希 `rt:{userId}` 保存 jti -> 过期时间戳(ms)。
 * 支持单设备登出（删除单个 jti）与全设备登出（删除整个 key）。
 */
@Injectable()
export class RefreshTokenService {
  constructor(private readonly redis: RedisService) {}

  private key(userId: number): string {
    return `rt:${userId}`
  }

  async store(userId: number, jti: string, ttlSeconds: number): Promise<void> {
    await this.redis.hset(this.key(userId), jti, String(Date.now() + ttlSeconds * 1000))
    await this.redis.expire(this.key(userId), ttlSeconds)
  }

  async exists(userId: number, jti: string): Promise<boolean> {
    const v = await this.redis.hget(this.key(userId), jti)
    if (!v) return false
    if (Number(v) < Date.now()) {
      await this.remove(userId, jti)
      return false
    }
    return true
  }

  async remove(userId: number, jti: string): Promise<void> {
    await this.redis.hdel(this.key(userId), jti)
  }

  async removeAll(userId: number): Promise<void> {
    await this.redis.del(this.key(userId))
  }
}
