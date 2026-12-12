import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import { Bell, Check, CheckCircle, Message, Sparkles, UserPlus } from './Icons';
import Avatar from './Avatar';
import { cn, notificationText, relativeTime } from '../utils/format';

const TYPE_ICON = {
  task_assigned: CheckCircle,
  comment_added: Message,
  task_completed: Check,
  project_added: UserPlus,
  mention: Sparkles,
};

export default function NotificationBell() {
  const { items, unreadCount, markRead, markAllRead, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleOpen = () => {
    setOpen((current) => !current);
    if (!open) refresh();
  };

  const handleClick = async (notification) => {
    await markRead(notification._id);
    setOpen(false);
    if (notification.projectId?._id && notification.taskId?._id) {
      navigate(`/projects/${notification.projectId._id}?task=${notification.taskId._id}`);
    } else if (notification.projectId?._id) {
      navigate(`/projects/${notification.projectId._id}`);
    } else {
      navigate('/notifications');
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={handleOpen}
        className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-scale-in dark:border-slate-800 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Mark all read
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-slate-400">You're all caught up.</p>
            )}
            {items.slice(0, 8).map((notification) => {
              const Icon = TYPE_ICON[notification.type] || Bell;
              return (
                <button
                  key={notification._id}
                  type="button"
                  onClick={() => handleClick(notification)}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-0 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/60',
                    !notification.read && 'bg-indigo-50/60 dark:bg-indigo-500/5'
                  )}
                >
                  <Avatar user={notification.actorId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      {notificationText(notification)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {relativeTime(notification.createdAt)}
                    </p>
                  </div>
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate('/notifications');
            }}
            className="block w-full border-t border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-indigo-600 transition hover:bg-slate-50 dark:border-slate-800 dark:text-indigo-400 dark:hover:bg-slate-800"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
