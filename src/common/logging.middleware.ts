import { Injectable, NestMiddleware } from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'
import { AuditService } from '../audit/audit.service'
import { appendLog, devAccessLog } from './logger'

/**
 * 全局访问日志中间件：在请求链路最前端（守卫 / 封禁中间件之前）注册
 * res.on('finish')，以便在响应完成时异步写入一条 API 访问日志。
 * 因此无论请求最终是成功（2xx）、被守卫拒绝（401/403）还是被封禁（403），
 * 都会被记录，且能捕获异常过滤器最终设置的状态码。
 * 健康检查与 OPTIONS 预检请求会被跳过。
 */
@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  constructor(private readonly audit: AuditService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const url = (req.originalUrl || req.url || '') as string
    if (url.startsWith('/health') || req.method === 'OPTIONS') {
      return next()
    }

    const start = Date.now()
    const method = req.method
    const path = url.split('?')[0]
    const ua = (req.headers && req.headers['user-agent']) as string | undefined
    const xff = req.headers && (req.headers['x-forwarded-for'] as string | undefined)
    const ip: string | undefined =
      (typeof xff === 'string' ? xff.split(',')[0].trim() : undefined) ||
      (req.ip as string | undefined) ||
      (req.socket && (req.socket.remoteAddress as string | undefined))

    res.on('finish', () => {
      const user = (req as any).user
      const time = new Date().toISOString()
      const entry = {
        time,
        method,
        path,
        status: res.statusCode || 0,
        latency: Date.now() - start,
        ip: typeof ip === 'string' ? ip : undefined,
        userId: user?.id,
        userAgent: typeof ua === 'string' ? ua : undefined,
        action: `${method} ${path}`,
      }
      this.audit.logApi(entry).catch(() => {
        // 日志写入失败不影响主流程
      })
      // 持久化到日志文件（按天滚动）
      appendLog('access', entry)
      // 开发模式在终端彩色打印
      devAccessLog(entry)
    })

    next()
  }
}
