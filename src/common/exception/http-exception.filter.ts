import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { BusinessException } from './business.exception'
import { ErrorCode, ErrorMessage } from '../constants/errors'

/**
 * 全局异常处理：将任意异常统一映射为 { code, message, data: null }。
 * - BusinessException：使用其携带的 code / message
 * - 其他 HttpException：code 取 HTTP 状态码，message 取框架消息（校验错误会拼合）
 * - 未知异常：返回 500
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let code = HttpStatus.INTERNAL_SERVER_ERROR
    let message = ErrorMessage[ErrorCode.INTERNAL]

    if (exception instanceof BusinessException) {
      code = exception.code
      message = exception.message
    } else if (exception instanceof HttpException) {
      code = exception.getStatus()
      const res = exception.getResponse()
      if (typeof res === 'string') {
        message = res
      } else if (typeof res === 'object' && res !== null) {
        const r = res as Record<string, any>
        if (Array.isArray(r.message)) {
          message = r.message.join('; ')
        } else if (typeof r.message === 'string') {
          message = r.message
        } else if (typeof r.error === 'string') {
          message = r.error
        }
      }
    }

    if (code === HttpStatus.INTERNAL_SERVER_ERROR) {
      // 避免向客户端泄露堆栈
      message = ErrorMessage[ErrorCode.INTERNAL]
    }

    response.status(code).json({
      code,
      message,
      data: null,
      path: request.url,
    })
  }
}
