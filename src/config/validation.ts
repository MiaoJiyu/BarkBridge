import { ConfigService } from '@nestjs/config'

/**
 * 启动前校验关键环境变量，缺失或非法则直接抛错，避免运行时才发现配置问题。
 */
export function validateConfig(config: ConfigService): void {
  const required = ['jwt.secret', 'aesKey']
  for (const key of required) {
    const value = config.get<string>(key)
    if (!value) {
      throw new Error(`缺少必要环境变量: ${key}`)
    }
  }

  const aesKey = config.get<string>('aesKey')
  if (aesKey && !/^[0-9a-fA-F]{64}$/.test(aesKey)) {
    throw new Error('AES_KEY 必须为 64 位十六进制字符串（32 字节）')
  }

  if (!aesKey) {
    throw new Error('AES_KEY 未配置，推送密钥无法加密存储')
  }
}
