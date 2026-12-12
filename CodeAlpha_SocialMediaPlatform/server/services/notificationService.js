import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/io.js';

export const createNotification = async ({
  recipient,
  sender,
  type,
  post = null,
  comment = null,
  message = '',
}) => {
  if (!recipient || !sender || String(recipient) === String(sender)) return null;

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    post,
    comment,
    message: message.slice(0, 200),
  });

  const populated = await notification.populate([
    { path: 'sender', select: 'name username avatar' },
    { path: 'post', select: 'content media' },
  ]);

  emitToUser(recipient, 'notification:new', populated.toJSON());
  return populated;
};

export const notifyMentions = async ({ text, sender, post, comment = null }) => {
  const { extractMentions } = await import('../utils/slug.js');
  const usernames = extractMentions(text);
  if (!usernames.length) return;

  const User = (await import('../models/User.js')).default;
  const users = await User.find({ username: { $in: usernames } }).select('_id');

  await Promise.all(
    users.map((user) =>
      createNotification({
        recipient: user._id,
        sender,
        type: 'mention',
        post,
        comment,
        message: text.slice(0, 120),
      }),
    ),
  );
};
