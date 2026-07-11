import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { AuthUser } from '../types/auth-user'

/**
 * 注入当前登录用户：`@CurrentUser()` 取整个对象，`@CurrentUser('id')` 取字段。
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext): any => {
    const request = ctx.switchToHttp().getRequest()
    const user = request.user as AuthUser
    return data ? user?.[data] : user
  },
)
