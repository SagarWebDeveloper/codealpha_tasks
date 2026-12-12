import api from './api.js';

export const postService = {
  feed: (page = 1, limit = 10) =>
    api.get('/posts/feed', { params: { page, limit } }).then((res) => res.data),
  explore: (page = 1, limit = 10) =>
    api.get('/posts/explore', { params: { page, limit } }).then((res) => res.data),
  trending: (limit = 6) => api.get('/posts/trending', { params: { limit } }).then((res) => res.data),
  get: (id) => api.get(`/posts/${id}`).then((res) => res.data),
  create: (formData) =>
    api
      .post('/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data),
  update: (id, formData) =>
    api
      .put(`/posts/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data),
  remove: (id) => api.delete(`/posts/${id}`).then((res) => res.data),
  like: (id) => api.post(`/posts/${id}/like`).then((res) => res.data),
  unlike: (id) => api.delete(`/posts/${id}/like`).then((res) => res.data),
  bookmark: (id) => api.post(`/posts/${id}/bookmark`).then((res) => res.data),
  unbookmark: (id) => api.delete(`/posts/${id}/bookmark`).then((res) => res.data),
  bookmarks: (page = 1, limit = 10) =>
    api.get('/posts/bookmarks', { params: { page, limit } }).then((res) => res.data),
  search: (q, page = 1) =>
    api.get('/posts/search', { params: { q, page } }).then((res) => res.data),
  byTag: (tag, page = 1, limit = 10) =>
    api.get(`/posts/tag/${tag}`, { params: { page, limit } }).then((res) => res.data),
  comments: (postId, page = 1) =>
    api.get(`/posts/${postId}/comments`, { params: { page } }).then((res) => res.data),
  addComment: (postId, content) =>
    api.post(`/posts/${postId}/comments`, { content }).then((res) => res.data),
  deleteComment: (id) => api.delete(`/comments/${id}`).then((res) => res.data),
};
