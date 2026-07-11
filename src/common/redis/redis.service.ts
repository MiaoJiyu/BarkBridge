import { Injectable, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis

  constructor(private readonly config: ConfigService) {
    const redis = this.config.get<any>('redis')
    this.client = new Redis({
      host: redis.host,
      port: redis.port,
      password: redis.password || undefined,
      enableOfflineQueue: true,
      maxRetriesPerRequest: 3,
    })
    this.client.on('error', (err) => {
      console.error('[Redis] 连接错误:', err.message)
    })
  }

  getClient(): Redis {
    return this.client
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds && ttlSeconds > 0) {
      await this.client.set(key, value, 'EX', ttlSeconds)
    } else {
      await this.client.set(key, value)
    }
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key)
  }

  async del(key: string): Promise<number> {
    return this.client.del(key)
  }

  async exists(key: string): Promise<number> {
    return this.client.exists(key)
  }

  /** 哈希存储，用于 Refresh Token 管理 */
  async hset(key: string, field: string, value: string): Promise<number> {
    return this.client.hset(key, field, value)
  }

  async hget(key: string, field: string): Promise<string | null> {
    return this.client.hget(key, field)
  }

  async hdel(key: string, field: string): Promise<number> {
    return this.client.hdel(key, field)
  }

  async expire(key: string, ttlSeconds: number): Promise<number> {
    return this.client.expire(key, ttlSeconds)
  }

  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern)
  }

  onModuleDestroy() {
    this.client.disconnect()
  }
}
