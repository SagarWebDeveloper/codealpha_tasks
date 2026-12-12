import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

const socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(socket.connected);
  const joinedProjects = useRef(new Set());

  useEffect(() => {
    if (!user) {
      joinedProjects.current.clear();
      if (socket.connected) socket.disconnect();
      setConnected(false);
      return undefined;
    }

    const handleConnect = () => {
      setConnected(true);
      joinedProjects.current.forEach((projectId) => {
        socket.emit('project:join', projectId);
      });
    };
    const handleDisconnect = () => setConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (!socket.connected) socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
    };
  }, [user]);

  const joinProject = useCallback((projectId) => {
    if (!projectId) return;
    joinedProjects.current.add(String(projectId));
    if (socket.connected) socket.emit('project:join', String(projectId));
  }, []);

  const leaveProject = useCallback((projectId) => {
    if (!projectId) return;
    joinedProjects.current.delete(String(projectId));
    if (socket.connected) socket.emit('project:leave', String(projectId));
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected, joinProject, leaveProject }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
}

export default SocketContext;
