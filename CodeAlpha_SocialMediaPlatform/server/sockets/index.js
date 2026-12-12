import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/token.js';

const presence = new Map();

const parseCookies = (header = '') => {
  const result = {};
  header.split(';').forEach((part) => {
    const index = part.indexOf('=');
    if (index === -1) return;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  });
  return result;
};

const addPresence = (userId, socketId) => {
  if (!presence.has(userId)) presence.set(userId, new Set());
  presence.get(userId).add(socketId);
  return presence.get(userId).size === 1;
};

const removePresence = (userId, socketId) => {
  const sockets = presence.get(userId);
  if (!sockets) return false;
  sockets.delete(socketId);
  if (!sockets.size) {
    presence.delete(userId);
    return true;
  }
  return false;
};

const isParticipant = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;
  const member = conversation.participants.some((id) => String(id) === String(userId));
  return member ? conversation : null;
};

export const initSockets = (io) => {
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token = cookies[env.cookieName];
      if (!token) return next(new Error('Not authenticated'));

      const payload = verifyToken(token);
      const user = await User.findById(payload.id).select('name username avatar isBanned');
      if (!user) return next(new Error('Account not found'));
      if (user.isBanned) return next(new Error('Account suspended'));

      socket.user = {
        id: String(user._id),
        name: user.name,
        username: user.username,
        avatar: user.avatar,
      };
      next();
    } catch {
      next(new Error('Not authenticated'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    const isFirstConnection = addPresence(userId, socket.id);

    socket.join(`user:${userId}`);
    socket.emit('presence:init', { userId, userIds: [...presence.keys()] });

    socket.on('presence:list', () => {
      socket.emit('presence:init', { userId, userIds: [...presence.keys()] });
    });

    try {
      const conversations = await Conversation.find({ participants: userId }).select('_id').lean();
      conversations.forEach((conversation) => socket.join(`conversation:${conversation._id}`));
    } catch {
      // ignore room-join failures
    }

    if (isFirstConnection) {
      socket.broadcast.emit('presence:update', { userId, online: true });
    }

    socket.on('chat:join', async (conversationId) => {
      const conversation = await isParticipant(conversationId, userId);
      if (conversation) socket.join(`conversation:${conversationId}`);
    });

    socket.on('chat:leave', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('chat:message', async (payload = {}, ack) => {
      try {
        const text = String(payload.text || '').trim();
        if (!text || text.length > 2000) {
          throw new Error('Message must be 1-2000 characters');
        }

        const conversation = await isParticipant(payload.conversationId, userId);
        if (!conversation) throw new Error('You are not part of this conversation');

        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          text,
          readBy: [userId],
        });

        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        await message.populate('sender', 'name username avatar');
        const outgoing = { ...message.toJSON(), conversation: String(conversation._id) };

        io.to(`conversation:${conversation._id}`).emit('chat:message', outgoing);

        conversation.participants
          .filter((id) => String(id) !== userId)
          .forEach((id) => {
            io.to(`user:${id}`).emit('chat:conversation-updated', {
              conversationId: String(conversation._id),
              message: outgoing,
            });
            io.to(`user:${id}`).emit('chat:notify', {
              conversationId: String(conversation._id),
              sender: socket.user,
              text,
            });
          });

        if (typeof ack === 'function') ack({ ok: true, message: outgoing });
      } catch (error) {
        if (typeof ack === 'function') ack({ ok: false, error: error.message });
        socket.emit('chat:error', { message: error.message });
      }
    });

    socket.on('chat:typing', async ({ conversationId, isTyping } = {}) => {
      const conversation = await isParticipant(conversationId, userId);
      if (!conversation) return;
      socket.to(`conversation:${conversationId}`).emit('chat:typing', {
        conversationId: String(conversationId),
        userId,
        name: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('chat:seen', async ({ conversationId } = {}) => {
      const conversation = await isParticipant(conversationId, userId);
      if (!conversation) return;

      await Message.updateMany(
        { conversation: conversation._id, readBy: { $ne: userId } },
        { $addToSet: { readBy: userId } },
      );
      io.to(`conversation:${conversationId}`).emit('chat:seen', {
        conversationId: String(conversationId),
        userId,
      });
    });

    socket.on('disconnect', async () => {
      const wentOffline = removePresence(userId, socket.id);
      if (wentOffline) {
        const lastSeen = new Date();
        await User.updateOne({ _id: userId }, { lastSeen }).catch(() => {});
        io.emit('presence:update', { userId, online: false, lastSeen });
      }
    });
  });
};
