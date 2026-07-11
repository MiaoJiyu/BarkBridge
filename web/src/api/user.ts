import request from './request'

export const userApi = {
  profile: () => request.get('/user/profile'),
  updateProfile: (d: any) => request.put('/user/profile', d),
  changePassword: (d: any) => request.put('/user/password', d),
  setReject: (enable: boolean) =>
    request.put('/user/reject-push', { enable, confirmed: true }),
  setEmergency: (enable: boolean) =>
    request.put('/user/emergency-mode', { enable, confirmed: true }),
  listServers: () => request.get('/user/push-servers'),
  createServer: (d: any) => request.post('/user/push-servers', d),
  updateServer: (id: number, d: any) =>
    request.put(`/user/push-servers/${id}`, d),
  deleteServer: (id: number) =>
    request.delete(`/user/push-servers/${id}`),
  verifyServer: (id: number) =>
    request.post(`/user/push-servers/${id}/verify`),
}
