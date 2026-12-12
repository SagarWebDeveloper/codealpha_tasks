import api from './api.js';

export const messageService = {
  conversations: () => api.get('/messages/conversations').then((res) => res.data),
  start: (recipientId) =>
    api.post('/messages/conversations', { recipientId }).then((res) => res.data),
  messages: (conversationId, page = 1, limit = 30) =>
    api
      .get(`/messages/conversations/${conversationId}/messages`, { params: { page, limit } })
      .then((res) => res.data),
  send: (conversationId, text) =>
    api
      .post(`/messages/conversations/${conversationId}/messages`, { text })
      .then((res) => res.data),
  markRead: (conversationId) =>
    api.put(`/messages/conversations/${conversationId}/read`).then((res) => res.data),
  unreadCount: () => api.get('/messages/unread-count').then((res) => res.data),
};
