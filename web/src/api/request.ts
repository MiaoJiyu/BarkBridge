import axios from 'axios'
import { ElMessage } from 'element-plus'

const TOKEN_KEY = 'bb_token'
const REFRESH_KEY = 'bb_refresh'

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || ''
}
export function setToken(token: string, refresh: string) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(REFRESH_KEY, refresh)
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}
export function getRefresh(): string {
  return localStorage.getItem(REFRESH_KEY) || ''
}

const instance = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

instance.interceptors.request.use((cfg) => {
  const token = getToken()
  if (token) {
    cfg.headers = cfg.headers || {}
    cfg.headers['Authorization'] = `Bearer ${token}`
  }
  return cfg
})

let refreshing = false
let waiters: Array<(t: string) => void> = []

instance.interceptors.response.use(
  (resp) => {
    const body = resp.data
    if (body && typeof body.code === 'number') {
      if (body.code === 200 || body.code === 201 || body.code === 205) {
        return body.data
      }
      // 账户被锁定（紧急安全模式）：强制退出登录
      if (body.code === 423) {
        clearToken()
        window.location.href = '/login?emergency=1'
        return Promise.reject(new Error(body.message || '账户已锁定'))
      }
      if (body.code === 401 && getRefresh() && !resp.config.url?.includes('/auth/refresh')) {
        return refreshThenRetry(resp.config)
      }
      ElMessage.error(body.message || '请求失败')
      return Promise.reject(new Error(body.message || 'error'))
    }
    return body
  },
  (error) => {
    const body = error?.response?.data
    const msg = body?.message || error?.message || '网络错误'
    // 令牌失效/被强制登出：清理本地状态并跳回登录
    if (error?.response?.status === 423) {
      clearToken()
      window.location.href = '/login?emergency=1'
      return Promise.reject(error)
    }
    if (error?.response?.status === 401 && getRefresh() && !error.config?.url?.includes('/auth/refresh')) {
      return refreshThenRetry(error.config)
    }
    ElMessage.error(msg)
    return Promise.reject(error)
  },
)

function refreshThenRetry(config: any): Promise<any> {
  if (refreshing) {
    return new Promise((resolve) => {
      waiters.push((token: string) => {
        config.headers = config.headers || {}
        config.headers['Authorization'] = `Bearer ${token}`
        resolve(instance(config))
      })
    })
  }
  refreshing = true
  return instance
    .post('/auth/refresh', { refreshToken: getRefresh() })
    .then((res: any) => {
      setToken(res.token, res.refreshToken)
      config.headers = config.headers || {}
      config.headers['Authorization'] = `Bearer ${res.token}`
      return instance(config)
    })
    .catch(() => {
      clearToken()
      window.location.href = '/login'
      return Promise.reject(new Error('登录已过期'))
    })
    .finally(() => {
      refreshing = false
      const ws = waiters
      waiters = []
      ws.forEach((fn) => fn(getToken()))
    })
}

// 拦截器已将成功响应解包为 data，这里将实例类型收窄为返回 any
interface ApiClient {
  get: <T = any>(url: string, config?: any) => Promise<T>
  post: <T = any>(url: string, data?: any, config?: any) => Promise<T>
  put: <T = any>(url: string, data?: any, config?: any) => Promise<T>
  delete: <T = any>(url: string, config?: any) => Promise<T>
  interceptors: typeof instance.interceptors
}

const request = instance as unknown as ApiClient
export default request
