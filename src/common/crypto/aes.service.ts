import { Injectable, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

/**
 * 推送密钥加密存储：AES-256-GCM。
 * 密文格式：base64( iv(12) | authTag(16) | ciphertext )
 */
@Injectable()
export class AesService implements OnModuleInit {
  private key!: Buffer
  private readonly algorithm = 'aes-256-gcm'

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const hex = this.config.get<string>('aesKey')
    if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
      throw new Error('AES_KEY 配置非法，无法初始化加密服务')
    }
    this.key = Buffer.from(hex, 'hex')
  }

  encrypt(plain: string): string {
    const iv = randomBytes(12)
    const cipher = createCipheriv(this.algorithm, this.key, iv)
    const encrypted = Buffer.concat([
      cipher.update(plain, 'utf8'),
      cipher.final(),
    ])
    const tag = cipher.getAuthTag()
    return Buffer.concat([iv, tag, encrypted]).toString('base64')
  }

  decrypt(payload: string): string {
    const buf = Buffer.from(payload, 'base64')
    const iv = buf.subarray(0, 12)
    const tag = buf.subarray(12, 28)
    const encrypted = buf.subarray(28)
    const decipher = createDecipheriv(this.algorithm, this.key, iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8')
  }
}
