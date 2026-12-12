import Notification from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/slug.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  const onlyUnread = req.query.unread === 'true';

  const query = { recipient: req.user._id, ...(onlyUnread ? { read: false } : {}) };

  const [notifications, unreadCount, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit + 1)
      .populate('sender', 'name username avatar')
      .populate('post', 'content media'),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
    Notification.countDocuments({ recipient: req.user._id }),
  ]);

  const hasMore = notifications.length > limit;
  const sliced = hasMore ? notifications.slice(0, limit) : notifications;

  res.json({ success: true, notifications: sliced, unreadCount, page, hasMore, total });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    read: false,
  });
  res.json({ success: true, unreadCount });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { read: true },
    { new: true },
  );
  if (!notification) throw ApiError.notFound('Notification not found');

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    read: false,
  });
  res.json({ success: true, notification, unreadCount });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  res.json({ success: true, unreadCount: 0 });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id,
  });
  if (!notification) throw ApiError.notFound('Notification not found');

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    read: false,
  });
  res.json({ success: true, unreadCount });
});
