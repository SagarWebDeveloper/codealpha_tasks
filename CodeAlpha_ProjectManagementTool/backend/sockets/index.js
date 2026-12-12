import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import ProjectMember from '../models/ProjectMember.js';

let io = null;

const parseCookies = (header = '') =>
  header.split(';').reduce((acc, part) => {
    const index = part.indexOf('=');
    if (index > -1) {
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      if (key) acc[key] = decodeURIComponent(value);
    }
    return acc;
  }, {});

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const authHeader = socket.handshake.headers.authorization || '';
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      const token = socket.handshake.auth?.token || cookies.token || bearer;

      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, env.JWT_SECRET);
      socket.userId = String(decoded.id);
      socket.join(`user:${socket.userId}`);
      return next();
    } catch (error) {
      return next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('project:join', async (projectId, ack) => {
      try {
        const membership = await ProjectMember.findOne({
          projectId,
          userId: socket.userId,
        });
        if (!membership) {
          if (typeof ack === 'function') ack({ success: false, message: 'Not a project member' });
          return;
        }
        socket.join(`project:${projectId}`);
        if (typeof ack === 'function') ack({ success: true });
      } catch (error) {
        if (typeof ack === 'function') ack({ success: false, message: 'Failed to join project' });
      }
    });

    socket.on('project:leave', (projectId) => {
      socket.leave(`project:${projectId}`);
    });
  });

  return io;
};

export const getIO = () => io;

export const emitToProject = (projectId, event, payload) => {
  if (io) io.to(`project:${projectId}`).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};
