import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios from 'axios'

export interface BarkPayload {
  baseUrl: string
  pushKey: string
  title?: string
  subtitle?: string
  body?: string
  markdown?: string
  advanced: Record<string, any>
}

export interface BarkResult {
  code: number
  body: any
}

/**
 * Bark 推送代理：统一以 JSON POST 方式请求目标 Bark 服务器。
 * 端点：{baseUrl}/{pushKey}，超时由配置 BARK_PROXY_TIMEOUT 控制。
 */
@Injectable()
export class BarkProxyService {
  constructor(private readonly config: ConfigService) {}

  async send(payload: BarkPayload): Promise<BarkResult> {
    const url =
      payload.baseUrl.replace(/\/+$/, '') + '/' + payload.pushKey
    const body: Record<string, any> = { ...(payload.advanced || {}) }
    if (payload.title) body.title = payload.title
    if (payload.subtitle) body.subtitle = payload.subtitle
    if (payload.markdown) {
      body.markdown = payload.markdown
    } else if (payload.body) {
      body.body = payload.body
    }

    const timeout = this.config.get<number>('barkProxyTimeout') || 10000
    try {
      const resp = await axios.post(url, body, {
        timeout,
        headers: { 'Content-Type': 'application/json' },
      })
      return { code: resp.status, body: resp.data }
    } catch (err: any) {
      if (axios.isAxiosError(err)) {
        const code = err.response?.status ?? 0
        const data = err.response?.data ?? err.message
        return { code, body: data }
      }
      return { code: 0, body: err?.message || '未知错误' }
    }
  }
}
