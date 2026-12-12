import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/index.js';

export const createNotification = async ({
  recipientId,
  actorId,
  type,
  projectId = null,
  taskId = null,
}) => {
  if (!recipientId) return null;
  if (String(recipientId) === String(actorId)) return null;

  const notification = await Notification.create({
    recipientId,
    actorId,
    type,
    projectId,
    taskId,
  });

  const populated = await notification.populate([
    { path: 'actorId', select: 'username name avatarUrl' },
    { path: 'projectId', select: 'name color' },
    { path: 'taskId', select: 'title' },
  ]);

  emitToUser(recipientId, 'notification:new', populated);
  return populated;
};

export const createNotifications = async (items) => {
  const results = await Promise.all(items.map((item) => createNotification(item)));
  return results.filter(Boolean);
};

export default createNotification;
