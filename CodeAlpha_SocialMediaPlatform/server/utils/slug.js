export const normalizeUsername = (value = '') => value.trim().toLowerCase();

export const normalizeEmail = (value = '') => value.trim().toLowerCase();

export const extractHashtags = (text = '') => {
  const matches = text.match(/#([a-zA-Z0-9_]{1,40})/g) || [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))].slice(0, 30);
};

export const extractMentions = (text = '') => {
  const matches = text.match(/@([a-zA-Z0-9_.]{2,30})/g) || [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))].slice(0, 20);
};

export const buildUsernameSuggestion = (name = 'user') => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20) || 'sphere';
  return `${base}${Math.floor(1000 + Math.random() * 9000)}`;
};

export const paginate = (page = 1, limit = 10) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
};
