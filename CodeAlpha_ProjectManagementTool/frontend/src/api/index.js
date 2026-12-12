import client from './client';

export const authApi = {
  me: () => client.get('/auth/me'),
  login: (payload) => client.post('/auth/login', payload),
  register: (payload) => client.post('/auth/register', payload),
  logout: () => client.post('/auth/logout'),
};

export const userApi = {
  search: (q) => client.get('/users/search', { params: { q } }),
  me: () => client.get('/users/me'),
  updateMe: (payload) => client.put('/users/me', payload),
};

export const projectApi = {
  list: () => client.get('/projects'),
  get: (id) => client.get(`/projects/${id}`),
  create: (payload) => client.post('/projects', payload),
  update: (id, payload) => client.put(`/projects/${id}`, payload),
  remove: (id) => client.delete(`/projects/${id}`),
  members: (id) => client.get(`/projects/${id}/members`),
  addMember: (id, payload) => client.post(`/projects/${id}/members`, payload),
  removeMember: (id, userId) => client.delete(`/projects/${id}/members/${userId}`),
  columns: (id) => client.get(`/projects/${id}/columns`),
  createColumn: (id, payload) => client.post(`/projects/${id}/columns`, payload),
  tasks: (id, params) => client.get(`/projects/${id}/tasks`, { params }),
};

export const columnApi = {
  update: (id, payload) => client.put(`/columns/${id}`, payload),
  remove: (id) => client.delete(`/columns/${id}`),
};

export const taskApi = {
  create: (payload) => client.post('/tasks', payload),
  get: (id) => client.get(`/tasks/${id}`),
  update: (id, payload) => client.put(`/tasks/${id}`, payload),
  remove: (id) => client.delete(`/tasks/${id}`),
  comments: (id) => client.get(`/tasks/${id}/comments`),
  addComment: (id, payload) => client.post(`/tasks/${id}/comments`, payload),
};

export const commentApi = {
  remove: (id) => client.delete(`/comments/${id}`),
};

export const notificationApi = {
  list: (params) => client.get('/notifications', { params }),
  markRead: (id) => client.put(`/notifications/${id}/read`),
  markAllRead: () => client.put('/notifications/read-all'),
};

export const dashboardApi = {
  myTasks: () => client.get('/dashboard/my-tasks'),
  activity: (params) => client.get('/dashboard/activity', { params }),
};

export const uploadApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return client.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
