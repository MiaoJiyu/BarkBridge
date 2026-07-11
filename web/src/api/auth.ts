import request from './request'

export const authApi = {
  login: (username: string, password: string) =>
    request.post('/auth/login', { username, password }),
  register: (d: any) => request.post('/auth/register', d),
  refresh: (refreshToken: string) =>
    request.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) =>
    request.post('/auth/logout', { refreshToken }),
  logoutAll: () => request.post('/auth/logout-all'),
}
