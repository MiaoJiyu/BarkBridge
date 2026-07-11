import request from './request'

export const adminApi = {
  dashboard: () => request.get('/admin/dashboard'),
  users: (q: any) => request.get('/admin/users', { params: q }),
  userDetail: (id: number) => request.get(`/admin/users/${id}`),
  updateUser: (id: number, d: any) =>
    request.put(`/admin/users/${id}`, d),
  createUser: (d: any) => request.post('/admin/users', d),
  resetPassword: (id: number, newPassword: string) =>
    request.put(`/admin/users/${id}/password-reset`, { newPassword }),
  forceLogout: (id: number) =>
    request.post(`/admin/users/${id}/force-logout`),
  ban: (id: number, d: any) => request.post(`/admin/users/${id}/ban`, d),
  unban: (id: number) => request.delete(`/admin/users/${id}/ban`),
  userFriends: (id: number) => request.get(`/admin/users/${id}/friends`),
  addFriend: (id: number, friendId: number) =>
    request.post(`/admin/users/${id}/friends`, { friendId }),
  removeFriend: (id: number, friendId: number) =>
    request.delete(`/admin/users/${id}/friends/${friendId}`),
  friendRequests: () => request.get('/admin/friend-requests'),
  forceAccept: (id: number) =>
    request.put(`/admin/friend-requests/${id}/force-accept`),
  forceReject: (id: number) =>
    request.put(`/admin/friend-requests/${id}/force-reject`),
  pushHistory: (q: any) => request.get('/admin/push-history', { params: q }),
  banFromHistory: (id: number, d: any) =>
    request.post(`/admin/push-history/${id}/ban-user`, d),
  bans: () => request.get('/admin/bans'),
  groups: () => request.get('/admin/groups'),
  groupPermissions: () => request.get('/admin/groups/permissions'),
  createGroup: (d: any) => request.post('/admin/groups', d),
  updateGroup: (id: number, d: any) =>
    request.put(`/admin/groups/${id}`, d),
  deleteGroup: (id: number) => request.delete(`/admin/groups/${id}`),
  logs: (q: any) => request.get('/admin/logs', { params: q }),
}
