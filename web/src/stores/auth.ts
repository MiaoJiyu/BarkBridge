import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import { getToken, setToken, clearToken } from '@/api/request'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getToken(),
    user: null as any,
  }),
  getters: {
    isLoggedIn: (s) => !!s.token,
    isAdmin: (s) => !!(s.user && s.user.roles && s.user.roles.includes('admin')),
  },
  actions: {
    /**
     * 判断当前用户是否拥有访问某个页面权限码的权限。
     * 管理员始终放行；否则按用户组 permissions 与 defaultEffect 判定。
     */
    pageAllowed(code: string): boolean {
      if (this.isAdmin) return true
      const g = (this.user as any)?.group
      if (!g) return true
      const perms = g.permissions || {}
      if (perms[code] === 'deny') return false
      if (perms[code] === 'allow') return true
      return (g.defaultEffect || 'allow') === 'allow'
    },
    async login(username: string, password: string) {
      const data = await authApi.login(username, password)
      setToken(data.token, data.refreshToken)
      this.token = data.token
      this.user = data.user
      return data.user
    },
    async fetchProfile() {
      const u = await userApi.profile()
      this.user = u
      return u
    },
    setUser(u: any) {
      this.user = u
    },
    logout() {
      try {
        authApi.logoutAll()
      } catch (e) {
        // ignore
      }
      clearToken()
      this.token = ''
      this.user = null
    },
  },
})
