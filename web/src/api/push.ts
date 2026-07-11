import request from './request'

export const pushApi = {
  send: (d: any) => request.post('/push', d),
  history: (page: number, size: number) =>
    request.get('/push/history', { params: { page, size } }),
  historyDetail: (id: number) => request.get(`/push/history/${id}`),
}
