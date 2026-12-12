import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { notificationApi } from '../api';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { useToast } from './ToastContext';
import { notificationText } from '../utils/format';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      const { data } = await notificationApi.list({ limit: 40 });
      setItems(data.data.items);
      setUnreadCount(data.data.unreadCount);
    } catch (error) {
      // silently ignore, will retry on next action
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!user) return undefined;

    const handleNew = (notification) => {
      setItems((current) =>
        current.some((item) => item._id === notification._id)
          ? current
          : [notification, ...current]
      );
      setUnreadCount((count) => count + 1);
      toast.info(notificationText(notification));
    };

    socket.on('notification:new', handleNew);
    return () => socket.off('notification:new', handleNew);
  }, [user, socket, toast]);

  const markRead = useCallback(
    async (id) => {
      const target = items.find((item) => item._id === id);
      if (target && target.read) return;
      setItems((current) => current.map((item) => (item._id === id ? { ...item, read: true } : item)));
      setUnreadCount((count) => Math.max(0, count - 1));
      try {
        await notificationApi.markRead(id);
      } catch (error) {
        // ignore
      }
    },
    [items]
  );

  const markAllRead = useCallback(async () => {
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
    try {
      await notificationApi.markAllRead();
    } catch (error) {
      // ignore
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{ items, unreadCount, loading, refresh, markRead, markAllRead }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within NotificationProvider');
  return context;
}

export default NotificationContext;
