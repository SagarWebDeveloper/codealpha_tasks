import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((res) => res.data),
  getUsers: (params) => api.get('/admin/users', { params }).then((res) => res.data),
  updateUserRole: (id, role) =>
    api.put(`/admin/users/${id}/role`, { role }).then((res) => res.data),
  toggleUserStatus: (id) => api.put(`/admin/users/${id}/status`).then((res) => res.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((res) => res.data),
};
