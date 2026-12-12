import Column from '../models/Column.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertProjectMember } from '../utils/access.js';
import { logActivity } from '../services/activityService.js';
import { emitToProject } from '../sockets/index.js';

export const getColumns = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  await assertProjectMember(projectId, req.user._id);

  const columns = await Column.find({ projectId }).sort({ order: 1, createdAt: 1 });

  res.status(200).json({ success: true, message: 'Columns', data: { columns } });
});

export const createColumn = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  await assertProjectMember(projectId, req.user._id);

  const { title, order } = req.body;
  if (!title || !String(title).trim()) {
    throw new HttpError(400, 'Column title is required');
  }

  let position = order;
  if (position === undefined || position === null) {
    const last = await Column.findOne({ projectId }).sort({ order: -1 });
    position = last ? last.order + 1 : 0;
  }

  const column = await Column.create({
    projectId,
    title: String(title).trim(),
    order: Number(position),
  });

  await logActivity({
    projectId,
    actorId: req.user._id,
    action: 'column:created',
    meta: { title: column.title },
  });

  emitToProject(projectId, 'column:created', column);

  res.status(201).json({ success: true, message: 'Column created', data: { column } });
});

export const updateColumn = asyncHandler(async (req, res) => {
  const column = await Column.findById(req.params.id);
  if (!column) throw new HttpError(404, 'Column not found');

  await assertProjectMember(column.projectId, req.user._id);

  if (typeof req.body.title === 'string') {
    if (!req.body.title.trim()) throw new HttpError(400, 'Column title cannot be empty');
    column.title = req.body.title.trim();
  }
  if (req.body.order !== undefined && req.body.order !== null) {
    column.order = Number(req.body.order);
  }

  await column.save();

  await logActivity({
    projectId: column.projectId,
    actorId: req.user._id,
    action: 'column:updated',
    meta: { title: column.title },
  });

  emitToProject(column.projectId, 'column:updated', column);

  res.status(200).json({ success: true, message: 'Column updated', data: { column } });
});

export const deleteColumn = asyncHandler(async (req, res) => {
  const column = await Column.findById(req.params.id);
  if (!column) throw new HttpError(404, 'Column not found');

  await assertProjectMember(column.projectId, req.user._id);

  const taskIds = await Task.find({ columnId: column._id }).distinct('_id');

  await Promise.all([
    Comment.deleteMany({ taskId: { $in: taskIds } }),
    Activity.deleteMany({ taskId: { $in: taskIds } }),
    Notification.deleteMany({ taskId: { $in: taskIds } }),
    Task.deleteMany({ columnId: column._id }),
  ]);

  await column.deleteOne();

  await logActivity({
    projectId: column.projectId,
    actorId: req.user._id,
    action: 'column:deleted',
    meta: { title: column.title },
  });

  emitToProject(column.projectId, 'column:deleted', {
    _id: column._id,
    projectId: column.projectId,
    taskIds,
  });

  res.status(200).json({ success: true, message: 'Column deleted', data: { _id: column._id } });
});

export default { getColumns, createColumn, updateColumn, deleteColumn };
