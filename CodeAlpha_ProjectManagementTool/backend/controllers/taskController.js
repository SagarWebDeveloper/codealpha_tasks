import Task from '../models/Task.js';
import Column from '../models/Column.js';
import ProjectMember from '../models/ProjectMember.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertProjectMember } from '../utils/access.js';
import { logActivity } from '../services/activityService.js';
import { createNotification } from '../services/notificationService.js';
import { emitToProject } from '../sockets/index.js';

const USER_FIELDS = 'username name avatarUrl';

const populateTask = (query) =>
  query.populate('assignees', USER_FIELDS).populate('createdById', USER_FIELDS);

export const getProjectTasks = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  await assertProjectMember(projectId, req.user._id);

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 1000));

  const filter = { projectId };
  if (req.query.columnId) filter.columnId = req.query.columnId;

  const [tasks, total] = await Promise.all([
    populateTask(Task.find(filter))
      .sort({ columnId: 1, order: 1, createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Tasks',
    data: { tasks, total, page, pages: Math.ceil(total / limit) || 1 },
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const {
    projectId,
    columnId,
    title,
    description = '',
    assignees = [],
    priority = 'medium',
    dueDate = null,
    labels = [],
    checklist = [],
  } = req.body;

  if (!projectId || !columnId || !title) {
    throw new HttpError(400, 'projectId, columnId and title are required');
  }

  await assertProjectMember(projectId, req.user._id);

  const column = await Column.findOne({ _id: columnId, projectId });
  if (!column) throw new HttpError(400, 'Column does not belong to this project');

  let order = req.body.order;
  if (order === undefined || order === null) {
    const last = await Task.findOne({ columnId }).sort({ order: -1 });
    order = last ? last.order + 1 : 0;
  }

  const task = await Task.create({
    projectId,
    columnId,
    title: String(title).trim(),
    description,
    assignees: Array.isArray(assignees) ? assignees : [],
    priority,
    dueDate: dueDate || null,
    labels: Array.isArray(labels) ? labels : [],
    checklist: Array.isArray(checklist) ? checklist : [],
    order: Number(order),
    createdById: req.user._id,
    completedAt: column.title.trim().toLowerCase() === 'done' ? new Date() : null,
  });

  const populated = await populateTask(Task.findById(task._id));

  await logActivity({
    projectId,
    taskId: task._id,
    actorId: req.user._id,
    action: 'task:created',
    meta: { title: task.title },
  });

  emitToProject(projectId, 'task:created', populated);

  await Promise.all(
    (Array.isArray(assignees) ? assignees : []).map((assigneeId) =>
      createNotification({
        recipientId: assigneeId,
        actorId: req.user._id,
        type: 'task_assigned',
        projectId,
        taskId: task._id,
      })
    )
  );

  res.status(201).json({ success: true, message: 'Task created', data: { task: populated } });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await populateTask(Task.findById(req.params.id));
  if (!task) throw new HttpError(404, 'Task not found');

  await assertProjectMember(task.projectId, req.user._id);

  const activities = await Activity.find({ taskId: task._id })
    .sort({ createdAt: 1 })
    .limit(100)
    .populate('actorId', USER_FIELDS);

  res.status(200).json({
    success: true,
    message: 'Task',
    data: { task, activities },
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');

  const membership = await assertProjectMember(task.projectId, req.user._id);

  const oldColumnId = String(task.columnId);
  const oldOrder = task.order;
  const oldAssignees = task.assignees.map(String);
  const wasCompleted = Boolean(task.completedAt);

  const {
    title,
    description,
    columnId,
    assignees,
    priority,
    dueDate,
    labels,
    checklist,
    order,
    completedAt,
    attachments,
  } = req.body;

  if (columnId && String(columnId) !== oldColumnId) {
    const column = await Column.findOne({ _id: columnId, projectId: task.projectId });
    if (!column) throw new HttpError(400, 'Column does not belong to this project');
    task.columnId = columnId;
    const isDoneColumn = column.title.trim().toLowerCase() === 'done';
    if (isDoneColumn && !task.completedAt) task.completedAt = new Date();
    if (!isDoneColumn && task.completedAt) task.completedAt = null;
  }

  if (typeof title === 'string') {
    if (!title.trim()) throw new HttpError(400, 'Task title cannot be empty');
    task.title = title.trim();
  }
  if (typeof description === 'string') task.description = description;
  if (Array.isArray(assignees)) task.assignees = assignees;
  if (priority) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (Array.isArray(labels)) task.labels = labels.map((l) => String(l).trim()).filter(Boolean);
  if (Array.isArray(checklist)) {
    task.checklist = checklist.map((item) => ({
      text: String(item.text || '').trim(),
      done: Boolean(item.done),
    })).filter((item) => item.text);
  }
  if (order !== undefined && order !== null) task.order = Number(order);
  if (Array.isArray(attachments)) task.attachments = attachments;
  if (completedAt !== undefined) {
    task.completedAt = completedAt ? new Date(completedAt) : null;
  }

  await task.save();

  const populated = await populateTask(Task.findById(task._id));

  const moved = String(task.columnId) !== oldColumnId || task.order !== oldOrder;
  const isCompleted = Boolean(task.completedAt);
  const completedNow = !wasCompleted && isCompleted;
  const reopenedNow = wasCompleted && !isCompleted;

  if (moved) {
    emitToProject(task.projectId, 'task:moved', populated);
    await logActivity({
      projectId: task.projectId,
      taskId: task._id,
      actorId: req.user._id,
      action: 'task:moved',
      meta: { title: task.title, columnId: task.columnId, order: task.order },
    });
  } else {
    emitToProject(task.projectId, 'task:updated', populated);
  }

  if (completedNow) {
    await logActivity({
      projectId: task.projectId,
      taskId: task._id,
      actorId: req.user._id,
      action: 'task:completed',
      meta: { title: task.title },
    });
    await Promise.all(
      task.assignees.map((assigneeId) =>
        createNotification({
          recipientId: assigneeId,
          actorId: req.user._id,
          type: 'task_completed',
          projectId: task.projectId,
          taskId: task._id,
        })
      )
    );
  } else if (reopenedNow) {
    await logActivity({
      projectId: task.projectId,
      taskId: task._id,
      actorId: req.user._id,
      action: 'task:reopened',
      meta: { title: task.title },
    });
  } else if (!moved) {
    await logActivity({
      projectId: task.projectId,
      taskId: task._id,
      actorId: req.user._id,
      action: 'task:updated',
      meta: { title: task.title },
    });
  }

  const newAssignees = task.assignees
    .map(String)
    .filter((id) => !oldAssignees.includes(id));

  await Promise.all(
    newAssignees.map((assigneeId) =>
      createNotification({
        recipientId: assigneeId,
        actorId: req.user._id,
        type: 'task_assigned',
        projectId: task.projectId,
        taskId: task._id,
      })
    )
  );

  res.status(200).json({ success: true, message: 'Task updated', data: { task: populated } });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');

  const membership = await assertProjectMember(task.projectId, req.user._id);

  const isCreator = String(task.createdById) === String(req.user._id);
  const isAdmin = ['owner', 'admin'].includes(membership.role);
  if (!isCreator && !isAdmin) {
    throw new HttpError(403, 'Only the task creator or a project admin can delete this task');
  }

  await Promise.all([
    Comment.deleteMany({ taskId: task._id }),
    Activity.deleteMany({ taskId: task._id }),
    Notification.deleteMany({ taskId: task._id }),
  ]);

  await logActivity({
    projectId: task.projectId,
    actorId: req.user._id,
    action: 'task:deleted',
    meta: { title: task.title },
  });

  const columnId = task.columnId;
  await task.deleteOne();

  emitToProject(task.projectId, 'task:deleted', { _id: task._id, columnId });

  res.status(200).json({ success: true, message: 'Task deleted', data: { _id: task._id } });
});

export const getComments = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');

  await assertProjectMember(task.projectId, req.user._id);

  const comments = await Comment.find({ taskId: task._id })
    .sort({ createdAt: 1 })
    .populate('authorId', USER_FIELDS);

  res.status(200).json({ success: true, message: 'Comments', data: { comments } });
});

export const addComment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');

  await assertProjectMember(task.projectId, req.user._id);

  const text = String(req.body.text || '').trim();
  if (!text) throw new HttpError(400, 'Comment text is required');

  const comment = await Comment.create({
    taskId: task._id,
    authorId: req.user._id,
    text,
  });

  const populated = await Comment.findById(comment._id).populate('authorId', USER_FIELDS);

  emitToProject(task.projectId, 'comment:created', populated);

  await logActivity({
    projectId: task.projectId,
    taskId: task._id,
    actorId: req.user._id,
    action: 'comment:added',
    meta: { title: task.title },
  });

  const mentionedUsernames = [
    ...new Set([...text.matchAll(/@([a-zA-Z0-9_]+)/g)].map((m) => m[1].toLowerCase())),
  ];

  let mentionedUserIds = [];
  if (mentionedUsernames.length) {
    const members = await ProjectMember.find({ projectId: task.projectId }).populate(
      'userId',
      'username'
    );
    mentionedUserIds = members
      .filter((m) => m.userId && mentionedUsernames.includes(m.userId.username))
      .map((m) => String(m.userId._id));
  }

  const assigneeIds = task.assignees.map(String);
  const commentRecipients = [...new Set([...assigneeIds, ...mentionedUserIds])].filter(
    (id) => String(id) !== String(req.user._id)
  );

  await Promise.all(
    commentRecipients.map((recipientId) =>
      createNotification({
        recipientId,
        actorId: req.user._id,
        type: mentionedUserIds.includes(String(recipientId)) ? 'mention' : 'comment_added',
        projectId: task.projectId,
        taskId: task._id,
      })
    )
  );

  res.status(201).json({ success: true, message: 'Comment added', data: { comment: populated } });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new HttpError(404, 'Comment not found');

  const task = await Task.findById(comment.taskId);
  if (!task) throw new HttpError(404, 'Task not found');

  const membership = await assertProjectMember(task.projectId, req.user._id);

  const isAuthor = String(comment.authorId) === String(req.user._id);
  const isAdmin = ['owner', 'admin'].includes(membership.role);
  if (!isAuthor && !isAdmin) {
    throw new HttpError(403, 'Only the author or a project admin can delete this comment');
  }

  const taskId = comment.taskId;
  const commentId = comment._id;
  await comment.deleteOne();

  emitToProject(task.projectId, 'comment:deleted', { _id: commentId, taskId });

  await logActivity({
    projectId: task.projectId,
    taskId,
    actorId: req.user._id,
    action: 'comment:deleted',
    meta: { title: task.title },
  });

  res.status(200).json({ success: true, message: 'Comment deleted', data: { _id: commentId } });
});

export default {
  getProjectTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getComments,
  addComment,
  deleteComment,
};
