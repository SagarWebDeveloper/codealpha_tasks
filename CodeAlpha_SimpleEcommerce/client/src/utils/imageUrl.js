const apiBase = import.meta.env.VITE_API_URL || '';

const placeholderSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f1f5f9"/><g fill="none" stroke="#cbd5e1" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M140 150h120l-12 130a16 16 0 0 1-16 14h-64a16 16 0 0 1-16-14z"/><path d="M170 150a30 30 0 0 1 60 0"/></g></svg>`;

export const PLACEHOLDER_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(placeholderSvg)}`;

export const getImageUrl = (path, fallback = PLACEHOLDER_IMAGE) => {
  if (!path) return fallback;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;

  if (path.startsWith('/uploads')) {
    if (/^https?:\/\//i.test(apiBase)) {
      return `${apiBase.replace(/\/api\/?$/, '')}${path}`;
    }
    return path;
  }

  return path;
};
