import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AtSign,
  Bell,
  BellOff,
  CheckCheck,
  Heart,
  MessageCircle,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useSocket } from '../context/SocketContext.jsx';
import { notificationService } from '../services/notificationService.js';
import { getErrorMessage } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import { Button, EmptyState, IconButton, Skeleton } from '../components/ui.jsx';
import { cn, timeAgo } from '../utils/format.js';

const TYPE_META = {
  like: { icon: Heart, className: 'bg-rose-500 text-white', text: 'liked your post' },
  comment: { icon: MessageCircle, className: 'bg-brand-500 text-white', text: 'commented on your post' },
  follow: { icon: UserPlus, className: 'bg-emerald-500 text-white', text: 'started following you' },
  mention: { icon: AtSign, className: 'bg-amber-500 text-white', text: 'mentioned you' },
  message: { icon: MessageCircle, className: 'bg-accent-500 text-white', text: 'sent you a message' },
};

const Notifications = () => {
  const navigate = useNavigate();
  const { socket, unreadNotifications, setUnreadNotifications } = useSocket();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    notificationService
      .list(1, 20)
      .then((data) => {
        if (!active) return;
        setItems(data.notifications || []);
        setHasMore(Boolean(data.hasMore));
        setPage(1);
        setUnreadNotifications(data.unreadCount || 0);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setUnreadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const handler = (notification) => {
      setItems((current) => {
        if (current.some((item) => item._id === notification._id)) return current;
        return [notification, ...current];
      });
    };
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  const markAllRead = async () => {
    setMarking(true);
    try {
      await notificationService.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadNotifications(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setMarking(false);
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await notificationService.list(page + 1, 20);
      setItems((current) => [...current, ...(data.notifications || [])]);
      setHasMore(Boolean(data.hasMore));
      setPage((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoadingMore(false);
    }
  };

  const openNotification = useCallback(
    async (notification) => {
      if (!notification.read) {
        try {
          const data = await notificationService.markRead(notification._id);
          setItems((current) =>
            current.map((item) => (item._id === notification._id ? { ...item, read: true } : item)),
          );
          setUnreadNotifications(data.unreadCount ?? Math.max(0, unreadNotifications - 1));
        } catch {
          // continue navigation anyway
        }
      }

      if (notification.type === 'follow') {
        navigate(`/u/${notification.sender?.username}`);
        return;
      }
      const postId = notification.post?._id || notification.post;
      if (postId) navigate(`/posts/${postId}`);
      else if (notification.sender?.username) navigate(`/u/${notification.sender.username}`);
    },
    [navigate, setUnreadNotifications, unreadNotifications],
  );

  const remove = async (event, id) => {
    event.stopPropagation();
    try {
      const data = await notificationService.remove(id);
      setItems((current) => current.filter((item) => item._id !== id));
      setUnreadNotifications(data.unreadCount || 0);
      toast.success('Notification removed');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between px-2 sm:px-0">
        <div>
          <h1 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
            <Bell className="h-5 w-5 text-brand-500" /> Notifications
            {unreadNotifications ? (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                {unreadNotifications}
              </span>
            ) : null}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Likes, comments, follows and mentions.</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={markAllRead}
          loading={marking}
          disabled={!unreadNotifications}
        >
          <CheckCheck className="h-4 w-4" /> Mark all read
        </Button>
      </div>

      {loading ? (
        <div className="card divide-y divide-slate-100 dark:divide-white/10">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 p-4">
              <Skeleton className="h-11 w-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="No notifications yet"
          description="When someone likes, comments, follows or mentions you, it will show up here in real time."
        />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-white/10">
          {items.map((notification) => {
            const meta = TYPE_META[notification.type] || TYPE_META.like;
            const Sender = notification.sender;
            return (
              <div
                key={notification._id}
                role="button"
                tabIndex={0}
                onClick={() => openNotification(notification)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') openNotification(notification);
                }}
                className={cn(
                  'group relative flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/5',
                  !notification.read && 'bg-brand-500/[0.04] dark:bg-brand-500/[0.06]',
                )}
              >
                <div className="relative shrink-0">
                  <Avatar user={Sender} size="md" />
                  <span
                    className={cn(
                      'absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-white dark:ring-slate-900',
                      meta.className,
                    )}
                  >
                    <meta.icon className="h-2.5 w-2.5" />
                  </span>
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm leading-snug text-slate-700 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {Sender?.name || 'Someone'}
                    </span>{' '}
                    <span className="text-slate-500 dark:text-slate-400">{meta.text}</span>
                  </p>
                  {notification.message ? (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      “{notification.message}”
                    </p>
                  ) : null}
                  {notification.type === 'like' && notification.post?.content ? (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      “{notification.post.content}”
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-slate-400">{timeAgo(notification.createdAt)}</p>
                </div>

                {!notification.read ? (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                ) : null}

                <IconButton
                  label="Delete notification"
                  size="sm"
                  onClick={(event) => remove(event, notification._id)}
                  className="opacity-0 transition group-hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>
            );
          })}
        </div>
      )}

      {hasMore ? (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" loading={loadingMore} onClick={loadMore}>
            Load older notifications
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default Notifications;
