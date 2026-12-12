import Activity from '../models/Activity.js';
import { emitToProject } from '../sockets/index.js';

export const logActivity = async ({
  projectId,
  taskId = null,
  actorId,
  action,
  meta = {},
}) => {
  const activity = await Activity.create({
    projectId,
    taskId,
    actorId,
    action,
    meta,
  });

  const populated = await activity.populate([
    { path: 'actorId', select: 'username name avatarUrl' },
  ]);

  emitToProject(projectId, 'activity:created', populated);
  return populated;
};

export default logActivity;
