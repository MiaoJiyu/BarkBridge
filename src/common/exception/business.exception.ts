import { HttpException } from '@nestjs/common'
import { ErrorCode, ErrorMessage } from '../constants/errors'

/**
 * 业务异常：HTTP 状态码与业务 code 一致，响应体由全局过滤器统一封装为
 * { code, message, data } 结构。
 */
export class BusinessException extends HttpException {
  constructor(
    public readonly code: number,
    message?: string,
  ) {
    const finalMessage = message ?? ErrorMessage[code] ?? 'error'
    super({ code, message: finalMessage }, code)
    this.message = finalMessage
  }
}
