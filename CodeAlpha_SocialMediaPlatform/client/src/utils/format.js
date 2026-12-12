import { formatDistanceToNowStrict, format } from 'date-fns';

export const timeAgo = (date) => {
  if (!date) return '';
  try {
    return formatDistanceToNowStrict(new Date(date), { addSuffix: true });
  } catch {
    return '';
  }
};

export const formatDate = (date, pattern = 'MMM d, yyyy') => {
  if (!date) return '';
  try {
    return format(new Date(date), pattern);
  } catch {
    return '';
  }
};

export const formatCount = (value = 0) => {
  const number = Number(value) || 0;
  if (number < 1000) return String(number);
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(number);
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const truncate = (text = '', length = 120) =>
  text.length > length ? `${text.slice(0, length).trim()}…` : text;

const AVATAR_GRADIENTS = [
  'from-brand-500 to-indigo-500',
  'from-rose-500 to-orange-400',
  'from-emerald-500 to-teal-400',
  'from-fuchsia-500 to-purple-500',
  'from-cyan-500 to-blue-500',
  'from-amber-500 to-pink-500',
];

export const gradientFor = (seed = '') => {
  const sum = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
};

export const pluralize = (count, word) => `${formatCount(count)} ${count === 1 ? word : `${word}s`}`;
