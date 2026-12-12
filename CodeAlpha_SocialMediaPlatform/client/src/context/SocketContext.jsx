import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext.jsx';
import { notificationService } from '../services/notificationService.js';
import { messageService } from '../services/messageService.js';

const SocketContext = createContext(null);

const NOTIFICATION_TEXT = {
  like: 'liked your post',
  comment: 'commented on your post',
  follow: 'started following you',
  mention: 'mentioned you',
  message: 'sent you a message',
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const refreshCounts = useCallback(async () => {
    if (!user) return;
    try {
      const [notifications, messages] = await Promise.all([
        notificationService.unreadCount(),
        messageService.unreadCount(),
      ]);
      setUnreadNotifications(notifications.unreadCount || 0);
      setUnreadMessages(messages.unreadCount || 0);
    } catch {
      // non-critical
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setSocket((current) => {
        current?.disconnect();
        return null;
      });
      return undefined;
    }

    const instance = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    setSocket(instance);
    refreshCounts();

    const handleNotification = (notification) => {
      setUnreadNotifications((count) => count + 1);
      const sender = notification.sender?.name || 'Someone';
      toast(`${sender} ${NOTIFICATION_TEXT[notification.type] || 'sent a notification'}`, {
        icon: '🔔',
        id: `notification-${notification._id}`,
      });
    };

    const handleChatNotify = (payload) => {
      setUnreadMessages((count) => count + 1);
      if (payload?.sender?.name) {
        toast(`${payload.sender.name}: ${payload.text}`, {
          icon: '💬',
          id: `chat-${payload.conversationId}`,
        });
      }
    };

    instance.on('notification:new', handleNotification);
    instance.on('chat:notify', handleChatNotify);

    return () => {
      instance.off('notification:new', handleNotification);
      instance.off('chat:notify', handleChatNotify);
      instance.disconnect();
      setSocket(null);
    };
  }, [user, refreshCounts]);

  const value = useMemo(
    () => ({
      socket,
      unreadNotifications,
      unreadMessages,
      setUnreadNotifications,
      setUnreadMessages,
      refreshCounts,
    }),
    [socket, unreadNotifications, unreadMessages, refreshCounts],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used inside SocketProvider');
  return context;
};
