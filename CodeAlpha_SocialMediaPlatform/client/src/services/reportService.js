import api from './api.js';

export const reportService = {
  create: (payload) => api.post('/reports', payload).then((res) => res.data),
};
