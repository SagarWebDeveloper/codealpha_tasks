import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/Loader';
import {
  Bell,
  Check,
  CheckCircle,
  Message,
  Sparkles,
  UserPlus,
} from '../components/Icons';
import { cn, notificationText, relativeTime } from '../utils/format';

const TYPE_ICON = {
  task_assigned: CheckCircle,
  comment_added: Message,
  task_completed: Check,
  project_added: UserPlus,
  mention: Sparkles,
};

const TYPE_TONE = {
  task_assigned: 'bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300',
  comment_added: 'bg-sky-50 text-sky-500 dark:bg-sky-500/10 dark:text-sky-300',
  task_completed: 'bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-300',
  project_added: 'bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-300',
  mention: 'bg-amber-50 text-amber-500 dark:bg-amber-500/10 dark:text-amber-300',
};

export default function Notifications() {
  const { items, unreadCount, loading, refresh, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClick = async (notification) => {
    await markRead(notification._id);
    if (notification.projectId?._id && notification.taskId?._id) {
      navigate(`/projects/${notification.projectId._id}?task=${notification.taskId._id}`);
    } else if (notification.projectId?._id) {
      navigate(`/projects/${notification.projectId._id}`);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : "You're all caught up."}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllRead} className="btn-secondary">
            <Check className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card p-4">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="When teammates assign you tasks, comment or mention you, it will show up here."
        />
      ) : (
        <ul className="space-y-2">
          {items.map((notification) => {
            const Icon = TYPE_ICON[notification.type] || Bell;
            const tone = TYPE_TONE[notification.type] || TYPE_TONE.task_assigned;
            return (
              <li key={notification._id}>
                <button
                  type="button"
                  onClick={() => handleClick(notification)}
                  className={cn(
                    'card flex w-full items-start gap-3 p-4 text-left transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-500/40',
                    !notification.read && 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-500/30 dark:bg-indigo-500/5'
                  )}
                >
                  <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', tone)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Avatar user={notification.actorId} size="xs" />
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                        {notificationText(notification)}
                      </p>
                    </div>
                    {notification.taskId?.title && (
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                        Task: {notification.taskId.title}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      {relativeTime(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.read && (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
