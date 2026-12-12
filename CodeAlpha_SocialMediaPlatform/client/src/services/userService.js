import api from './api.js';

export const userService = {
  getProfile: (username) => api.get(`/users/${username}`).then((res) => res.data),
  updateProfile: (formData) =>
    api
      .put('/users/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data),
  getUserPosts: (username, page = 1, limit = 9) =>
    api.get(`/users/${username}/posts`, { params: { page, limit } }).then((res) => res.data),
  followers: (username, page = 1) =>
    api.get(`/users/${username}/followers`, { params: { page } }).then((res) => res.data),
  following: (username, page = 1) =>
    api.get(`/users/${username}/following`, { params: { page } }).then((res) => res.data),
  follow: (id) => api.post(`/users/${id}/follow`).then((res) => res.data),
  unfollow: (id) => api.delete(`/users/${id}/follow`).then((res) => res.data),
  search: (q, limit = 10) => api.get('/users/search', { params: { q, limit } }).then((res) => res.data),
  suggested: (limit = 5) => api.get('/users/suggested', { params: { limit } }).then((res) => res.data),
};
