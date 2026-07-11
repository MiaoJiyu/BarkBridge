import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'

/**
 * 统一成功响应拦截器：将控制器返回值包裹为
 * { code: <HTTP 状态码>, message: 'success', data: <payload> }
 */
@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, { code: number; message: string; data: T | null }>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<{ code: number; message: string; data: T | null }> {
    const response = context.switchToHttp().getResponse()
    const statusCode = response.statusCode || 200
    return next.handle().pipe(
      map((data) => ({
        code: statusCode,
        message: 'success',
        data: data ?? null,
      })),
    )
  }
}
