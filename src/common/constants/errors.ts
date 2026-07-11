export enum ErrorCode {
  SUCCESS = 200,
  CREATED = 201,
  NO_CONTENT = 205,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  LOCKED = 423,
  TOO_MANY_REQUESTS = 429,
  BAD_GATEWAY = 502,
  INTERNAL = 500,
}

export const ErrorMessage: Record<number, string> = {
  [ErrorCode.SUCCESS]: 'success',
  [ErrorCode.CREATED]: 'success',
  [ErrorCode.NO_CONTENT]: 'success',
  [ErrorCode.BAD_REQUEST]: '请求参数错误',
  [ErrorCode.UNAUTHORIZED]: '用户名或密码错误',
  [ErrorCode.FORBIDDEN]: '账户已被封禁，请联系管理员',
  [ErrorCode.NOT_FOUND]: '资源不存在',
  [ErrorCode.CONFLICT]: '资源冲突，请检查后重试',
  [ErrorCode.LOCKED]: '账户处于紧急安全模式，请联系管理员',
  [ErrorCode.TOO_MANY_REQUESTS]: '请求过于频繁，请稍后再试',
  [ErrorCode.BAD_GATEWAY]: '推送服务器请求失败',
  [ErrorCode.INTERNAL]: '服务器内部错误',
}

/** 统一抛出业务异常 */
export class ApiError extends Error {
  constructor(
    public readonly code: number,
    message?: string,
  ) {
    super(message || ErrorMessage[code] || 'error')
    this.name = 'ApiError'
  }
}
