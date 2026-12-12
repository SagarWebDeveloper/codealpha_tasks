export const cn = (...values) => values.filter(Boolean).join(' ');

export const initials = (name = '', username = '') => {
  const source = (name || username || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const AVATAR_COLORS = [
  'bg-indigo-500',
  'bg-violet-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-teal-500',
  'bg-fuchsia-500',
];

export const colorFromString = (value = '') => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
};

export const PRIORITY_STYLES = {
  low: {
    label: 'Low',
    chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  medium: {
    label: 'Medium',
    chip: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  high: {
    label: 'High',
    chip: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
    dot: 'bg-orange-500',
  },
  urgent: {
    label: 'Urgent',
    chip: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
};

export const LABEL_COLORS = [
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
];

export const labelColor = (label = '') => {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  return LABEL_COLORS[Math.abs(hash) % LABEL_COLORS.length];
};

export const ROLE_STYLES = {
  owner: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  admin: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  member: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export const formatDate = (value, options = {}) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: options.year === false ? undefined : 'numeric',
  });
};

export const formatDateShort = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
};

export const relativeTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const seconds = Math.round(diff / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 45) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDate(date);
};

export const dueMeta = (task) => {
  if (!task?.dueDate) return null;
  const due = new Date(task.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(due);
  dueDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((dueDay - today) / (1000 * 60 * 60 * 24));

  if (task.completedAt) {
    return { label: formatDateShort(due), tone: 'text-slate-400 dark:text-slate-500' };
  }
  if (diffDays < 0) {
    return { label: `Overdue · ${formatDateShort(due)}`, tone: 'text-rose-600 dark:text-rose-400' };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'text-amber-600 dark:text-amber-400' };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'text-amber-600 dark:text-amber-400' };
  }
  return { label: formatDateShort(due), tone: 'text-slate-500 dark:text-slate-400' };
};

export const ACTIVITY_TEXT = {
  'task:created': 'created this task',
  'task:updated': 'updated this task',
  'task:moved': 'moved this task',
  'task:deleted': 'deleted a task',
  'task:completed': 'completed this task',
  'task:reopened': 'reopened this task',
  'comment:added': 'commented',
  'comment:deleted': 'deleted a comment',
  'member:added': 'added a member',
  'member:removed': 'removed a member',
  'project:created': 'created the project',
  'project:updated': 'updated the project',
  'column:created': 'created a column',
  'column:updated': 'updated a column',
  'column:deleted': 'deleted a column',
};

export const activityText = (activity) => {
  if (!activity) return '';
  const base = ACTIVITY_TEXT[activity.action] || 'updated';
  if (activity.meta?.title && ['task:created', 'task:updated', 'task:moved', 'task:completed', 'task:reopened', 'comment:added', 'comment:deleted'].includes(activity.action)) {
    return `${base} “${activity.meta.title}”`;
  }
  if (activity.action === 'member:added' && activity.meta?.username) {
    return `added ${activity.meta.username}`;
  }
  return base;
};

export const notificationText = (notification) => {
  const actor = notification?.actorId?.name || notification?.actorId?.username || 'Someone';
  const where = notification?.projectId?.name ? ` in ${notification.projectId.name}` : '';
  switch (notification?.type) {
    case 'task_assigned':
      return `${actor} assigned you a task${where}`;
    case 'comment_added':
      return `${actor} commented on a task${where}`;
    case 'task_completed':
      return `${actor} completed a task${where}`;
    case 'project_added':
      return `${actor} added you to a project${where}`;
    case 'mention':
      return `${actor} mentioned you${where}`;
    default:
      return `${actor} sent you a notification`;
  }
};
