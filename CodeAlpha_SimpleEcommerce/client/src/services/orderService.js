import api from './api';

export const orderService = {
  create: (payload) => api.post('/orders', payload).then((res) => res.data),
  getMyOrders: () => api.get('/orders/my-orders').then((res) => res.data),
  getById: (id) => api.get(`/orders/${id}`).then((res) => res.data),
  getAll: (params) => api.get('/orders', { params }).then((res) => res.data),
  updateStatus: (id, status) =>
    api.put(`/orders/${id}/status`, { status }).then((res) => res.data),
  cancel: (id) => api.put(`/orders/${id}/cancel`).then((res) => res.data),
};
