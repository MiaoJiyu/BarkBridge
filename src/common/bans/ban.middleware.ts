import { Injectable, NestMiddleware } from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'
import { BanService } from './ban.service'
import { BusinessException } from '../exception/business.exception'

/**
 * 封禁中间件：在请求链路最前端校验来源 IP 是否被封禁。
 * 用户名封禁由 user.status=3 在 JWT 校验阶段拦截。
 */
@Injectable()
export class BanMiddleware implements NestMiddleware {
  constructor(private readonly banService: BanService) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
      req.ip ||
      ''
    if (await this.banService.isIpBanned(ip)) {
      throw new BusinessException(403, '您的 IP 已被封禁，请联系管理员')
    }
    next()
  }
}
