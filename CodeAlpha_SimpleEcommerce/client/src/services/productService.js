import api from './api';

export const productService = {
  getAll: (params) => api.get('/products', { params }).then((res) => res.data),
  getById: (id, params) => api.get(`/products/${id}`, { params }).then((res) => res.data),
  getFeatured: () => api.get('/products/featured').then((res) => res.data),
  getRelated: (id) => api.get(`/products/${id}/related`).then((res) => res.data),
  getReviews: (id) => api.get(`/products/${id}/reviews`).then((res) => res.data),
  createReview: (payload) => api.post('/reviews', payload).then((res) => res.data),
  deleteReview: (id) => api.delete(`/reviews/${id}`).then((res) => res.data),
  create: (payload) => api.post('/products', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/products/${id}`, payload).then((res) => res.data),
  remove: (id) => api.delete(`/products/${id}`).then((res) => res.data),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api
      .post('/products/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data);
  },
};
