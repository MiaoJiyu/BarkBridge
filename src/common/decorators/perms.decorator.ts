import { SetMetadata } from '@nestjs/common'

export const PERMS_KEY = 'perms'

/**
 * 标记接口所需的权限码，配合 PermissionGuard 使用。
 * 例：@Perms('api:push:send')
 * 支持多个码：命中任意允许即放行，命中任意拒绝即拦截。
 */
export const Perms = (...codes: string[]) => SetMetadata(PERMS_KEY, codes)
