import request from './request'

export const friendsApi = {
  list: () => request.get('/friends'),
  search: (username: string) =>
    request.get('/friends/search', { params: { username } }),
  request: (d: any) => request.post('/friends/request', d),
  requests: () => request.get('/friends/requests'),
  accept: (id: number) =>
    request.put(`/friends/requests/${id}/accept`),
  reject: (id: number) =>
    request.put(`/friends/requests/${id}/reject`),
  remark: (friendId: number, remark: string) =>
    request.put(`/friends/${friendId}/remark`, { remark }),
  remove: (friendId: number) => request.delete(`/friends/${friendId}`),
  servers: (userId: number) => request.get(`/friends/${userId}/servers`),
}
