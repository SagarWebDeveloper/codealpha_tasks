import Notification from '../models/Notification.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = { recipientId: req.user._id };

  if (req.query.unread === 'true') filter.read = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actorId', 'username name avatarUrl')
      .populate('projectId', 'name color')
      .populate('taskId', 'title'),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: req.user._id, read: false }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Notifications',
    data: { items, total, page, pages: Math.ceil(total / limit) || 1, unreadCount },
  });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    recipientId: req.user._id,
  });
  if (!notification) throw new HttpError(404, 'Notification not found');

  notification.read = true;
  await notification.save();

  res.status(200).json({ success: true, message: 'Notification marked as read', data: { notification } });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipientId: req.user._id, read: false }, { read: true });
  res.status(200).json({ success: true, message: 'All notifications marked as read', data: null });
});

export default { getNotifications, markRead, markAllRead };
