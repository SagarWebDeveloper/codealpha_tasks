import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate } from '../utils/slug.js';
import { getIO, emitToUser } from '../sockets/io.js';

const USER_FIELDS = 'name username avatar lastSeen';

const assertParticipant = async (conversationId, userId) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw ApiError.notFound('Conversation not found');
  const isMember = conversation.participants.some((id) => String(id) === String(userId));
  if (!isMember) throw ApiError.forbidden('You are not part of this conversation');
  return conversation;
};

const shapeConversation = (conversation, viewerId, unreadCount = 0) => {
  const plain = conversation.toObject();
  const other = plain.participants.find(
    (participant) => String(participant._id || participant) !== String(viewerId),
  );
  return {
    id: plain._id,
    _id: plain._id,
    participant: other,
    lastMessage: plain.lastMessage,
    lastMessageAt: plain.lastMessageAt,
    unreadCount,
    updatedAt: plain.updatedAt,
  };
};

export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .sort({ lastMessageAt: -1 })
    .limit(100)
    .populate('participants', USER_FIELDS)
    .populate('lastMessage');

  const ids = conversations.map((conversation) => conversation._id);
  const unreadRows = ids.length
    ? await Message.aggregate([
        {
          $match: {
            conversation: { $in: ids },
            sender: { $ne: new mongoose.Types.ObjectId(req.user._id) },
            readBy: { $ne: new mongoose.Types.ObjectId(req.user._id) },
          },
        },
        { $group: { _id: '$conversation', count: { $sum: 1 } } },
      ])
    : [];

  const unreadMap = new Map(unreadRows.map((row) => [String(row._id), row.count]));
  const shaped = conversations.map((conversation) =>
    shapeConversation(conversation, req.user._id, unreadMap.get(String(conversation._id)) || 0),
  );

  res.json({ success: true, conversations: shaped });
});

export const getOrCreateConversation = asyncHandler(async (req, res) => {
  const { recipientId } = req.body;
  if (!recipientId || !mongoose.isValidObjectId(recipientId)) {
    throw ApiError.badRequest('A valid recipient is required');
  }
  if (String(recipientId) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot message yourself');
  }

  const recipient = await User.findById(recipientId);
  if (!recipient || recipient.isBanned) throw ApiError.notFound('User not found');

  let conversation = await Conversation.findOne({
    participants: { $all: [req.user._id, recipient._id], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, recipient._id],
      lastMessageAt: new Date(),
    });
  }

  await conversation.populate([
    { path: 'participants', select: USER_FIELDS },
    { path: 'lastMessage' },
  ]);

  res.json({ success: true, conversation: shapeConversation(conversation, req.user._id) });
});

export const getMessages = asyncHandler(async (req, res) => {
  const conversation = await assertParticipant(req.params.id, req.user._id);
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('sender', USER_FIELDS);

  const hasMore = messages.length > limit;
  const sliced = hasMore ? messages.slice(0, limit) : messages;

  res.json({ success: true, messages: sliced.reverse(), page, hasMore });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const conversation = await assertParticipant(req.params.id, req.user._id);
  const text = (req.body.text || '').trim();
  if (!text) throw ApiError.badRequest('Message cannot be empty');

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    text,
    readBy: [req.user._id],
  });

  conversation.lastMessage = message._id;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  await message.populate('sender', USER_FIELDS);
  const payload = { ...message.toJSON(), conversation: String(conversation._id) };

  const io = getIO();
  if (io) io.to(`conversation:${conversation._id}`).emit('chat:message', payload);
  conversation.participants
    .filter((id) => String(id) !== String(req.user._id))
    .forEach((id) => emitToUser(id, 'chat:conversation-updated', { conversationId: conversation._id }));

  res.status(201).json({ success: true, message: payload });
});

export const markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await assertParticipant(req.params.id, req.user._id);

  await Message.updateMany(
    { conversation: conversation._id, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } },
  );

  const io = getIO();
  if (io) {
    io.to(`conversation:${conversation._id}`).emit('chat:seen', {
      conversationId: String(conversation._id),
      userId: String(req.user._id),
    });
  }

  res.json({ success: true });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id }).select('_id').lean();
  const ids = conversations.map((conversation) => conversation._id);
  if (!ids.length) return res.json({ success: true, unreadCount: 0 });

  const count = await Message.countDocuments({
    conversation: { $in: ids },
    sender: { $ne: req.user._id },
    readBy: { $ne: req.user._id },
  });

  res.json({ success: true, unreadCount: count });
});
