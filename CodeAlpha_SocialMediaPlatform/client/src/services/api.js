import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 20000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || error?.message || fallback;

export const assetUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url;

  const base = import.meta.env.VITE_API_URL;
  if (base) {
    try {
      return `${new URL(base, window.location.origin).origin}${url}`;
    } catch {
      return url;
    }
  }
  return url;
};

export default api;
