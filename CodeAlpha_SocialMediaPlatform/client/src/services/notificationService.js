import api from './api.js';

export const notificationService = {
  list: (page = 1, limit = 20, unread = false) =>
    api.get('/notifications', { params: { page, limit, unread } }).then((res) => res.data),
  unreadCount: () => api.get('/notifications/unread-count').then((res) => res.data),
  markRead: (id) => api.put(`/notifications/${id}/read`).then((res) => res.data),
  markAllRead: () => api.put('/notifications/read-all').then((res) => res.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((res) => res.data),
};
