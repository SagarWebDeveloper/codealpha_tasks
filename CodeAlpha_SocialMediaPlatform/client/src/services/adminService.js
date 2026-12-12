import api from './api.js';

export const adminService = {
  stats: () => api.get('/admin/stats').then((res) => res.data),
  users: (page = 1, limit = 10, q = '') =>
    api.get('/admin/users', { params: { page, limit, q } }).then((res) => res.data),
  toggleBan: (id) => api.patch(`/admin/users/${id}/ban`).then((res) => res.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((res) => res.data),
  posts: (page = 1, limit = 10, q = '') =>
    api.get('/admin/posts', { params: { page, limit, q } }).then((res) => res.data),
  toggleVisibility: (id, hidden) =>
    api.patch(`/admin/posts/${id}/visibility`, { hidden }).then((res) => res.data),
  deletePost: (id) => api.delete(`/admin/posts/${id}`).then((res) => res.data),
  reports: (page = 1, limit = 10, status = '') =>
    api.get('/admin/reports', { params: { page, limit, status } }).then((res) => res.data),
  resolveReport: (id, status = 'resolved') =>
    api.patch(`/admin/reports/${id}`, { status }).then((res) => res.data),
};
