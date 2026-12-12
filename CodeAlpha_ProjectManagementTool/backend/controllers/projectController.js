import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Column from '../models/Column.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertProjectMember, assertProjectAdmin } from '../utils/access.js';
import { logActivity } from '../services/activityService.js';
import { createNotification } from '../services/notificationService.js';
import { emitToProject } from '../sockets/index.js';

const DEFAULT_COLUMNS = ['To Do', 'In Progress', 'Review', 'Done'];

export const listProjects = asyncHandler(async (req, res) => {
  const memberships = await ProjectMember.find({ userId: req.user._id }).populate({
    path: 'projectId',
    populate: { path: 'ownerId', select: 'username name avatarUrl' },
  });

  const valid = memberships.filter((m) => m.projectId);
  const projectIds = valid.map((m) => m.projectId._id);

  const [memberCounts, taskCounts] = await Promise.all([
    ProjectMember.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { projectId: { $in: projectIds } } },
      { $group: { _id: '$projectId', count: { $sum: 1 } } },
    ]),
  ]);

  const memberMap = Object.fromEntries(memberCounts.map((m) => [String(m._id), m.count]));
  const taskMap = Object.fromEntries(taskCounts.map((t) => [String(t._id), t.count]));

  const projects = valid.map((membership) => ({
    ...membership.projectId.toObject(),
    role: membership.role,
    memberCount: memberMap[String(membership.projectId._id)] || 0,
    taskCount: taskMap[String(membership.projectId._id)] || 0,
  }));

  res.status(200).json({ success: true, message: 'Projects', data: { projects } });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, description = '', color = '#6366f1' } = req.body;

  const project = await Project.create({
    name: String(name).trim(),
    description,
    color,
    ownerId: req.user._id,
  });

  await ProjectMember.create({
    projectId: project._id,
    userId: req.user._id,
    role: 'owner',
  });

  await Column.insertMany(
    DEFAULT_COLUMNS.map((title, index) => ({
      projectId: project._id,
      title,
      order: index,
    }))
  );

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    action: 'project:created',
    meta: { name: project.name },
  });

  res.status(201).json({
    success: true,
    message: 'Project created',
    data: { project: { ...project.toObject(), role: 'owner', memberCount: 1, taskCount: 0 } },
  });
});

export const getProject = asyncHandler(async (req, res) => {
  const membership = await assertProjectMember(req.params.id, req.user._id);

  const project = await Project.findById(req.params.id).populate(
    'ownerId',
    'username name avatarUrl'
  );
  if (!project) throw new HttpError(404, 'Project not found');

  const [memberCount, taskCount] = await Promise.all([
    ProjectMember.countDocuments({ projectId: project._id }),
    Task.countDocuments({ projectId: project._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Project',
    data: { project: { ...project.toObject(), role: membership.role, memberCount, taskCount } },
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  await assertProjectAdmin(req.params.id, req.user._id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, 'Project not found');

  const { name, description, color } = req.body;
  if (typeof name === 'string') {
    if (!name.trim()) throw new HttpError(400, 'Project name cannot be empty');
    project.name = name.trim();
  }
  if (typeof description === 'string') project.description = description;
  if (typeof color === 'string') project.color = color;

  await project.save();

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    action: 'project:updated',
    meta: { name: project.name },
  });

  emitToProject(project._id, 'project:updated', project);

  res.status(200).json({ success: true, message: 'Project updated', data: { project } });
});

export const deleteProject = asyncHandler(async (req, res) => {
  await assertProjectAdmin(req.params.id, req.user._id);

  const project = await Project.findById(req.params.id);
  if (!project) throw new HttpError(404, 'Project not found');

  const taskIds = await Task.find({ projectId: project._id }).distinct('_id');

  await Promise.all([
    Comment.deleteMany({ taskId: { $in: taskIds } }),
    Activity.deleteMany({ projectId: project._id }),
    Notification.deleteMany({ projectId: project._id }),
    Task.deleteMany({ projectId: project._id }),
    Column.deleteMany({ projectId: project._id }),
    ProjectMember.deleteMany({ projectId: project._id }),
  ]);

  await project.deleteOne();

  emitToProject(project._id, 'project:deleted', { _id: project._id });

  res.status(200).json({ success: true, message: 'Project deleted', data: { _id: project._id } });
});

export const getMembers = asyncHandler(async (req, res) => {
  await assertProjectMember(req.params.id, req.user._id);

  const members = await ProjectMember.find({ projectId: req.params.id })
    .populate('userId', 'username name email avatarUrl')
    .sort({ role: 1, joinedAt: 1 });

  const data = members
    .filter((m) => m.userId)
    .map((m) => ({
      _id: m._id,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.userId,
    }));

  res.status(200).json({ success: true, message: 'Members', data: { members: data } });
});

export const addMember = asyncHandler(async (req, res) => {
  await assertProjectAdmin(req.params.id, req.user._id);

  const identifier = String(req.body.usernameOrEmail || '').trim().toLowerCase();
  const role = req.body.role === 'admin' ? 'admin' : 'member';

  if (!identifier) throw new HttpError(400, 'Provide a username or email to invite');

  const user = await User.findOne({
    $or: [{ username: identifier }, { email: identifier }],
  });
  if (!user) throw new HttpError(404, 'No user found with that username or email');

  const existing = await ProjectMember.findOne({
    projectId: req.params.id,
    userId: user._id,
  });
  if (existing) throw new HttpError(409, 'That user is already a member of this project');

  const membership = await ProjectMember.create({
    projectId: req.params.id,
    userId: user._id,
    role,
  });

  await logActivity({
    projectId: req.params.id,
    actorId: req.user._id,
    action: 'member:added',
    meta: { userId: user._id, username: user.username, role },
  });

  await createNotification({
    recipientId: user._id,
    actorId: req.user._id,
    type: 'project_added',
    projectId: req.params.id,
  });

  emitToProject(req.params.id, 'member:added', {
    _id: membership._id,
    role: membership.role,
    joinedAt: membership.joinedAt,
    user: { _id: user._id, username: user.username, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
  });

  res.status(201).json({
    success: true,
    message: 'Member added',
    data: {
      member: {
        _id: membership._id,
        role: membership.role,
        joinedAt: membership.joinedAt,
        user: { _id: user._id, username: user.username, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
      },
    },
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { id: projectId, userId } = req.params;
  const requester = await assertProjectMember(projectId, req.user._id);

  const target = await ProjectMember.findOne({ projectId, userId });
  if (!target) throw new HttpError(404, 'Member not found');

  if (target.role === 'owner') {
    throw new HttpError(400, 'The project owner cannot be removed');
  }

  const isSelf = String(req.user._id) === String(userId);

  if (!isSelf) {
    if (requester.role === 'member') {
      throw new HttpError(403, 'Only admins or the owner can remove members');
    }
    if (target.role === 'admin' && requester.role !== 'owner') {
      throw new HttpError(403, 'Only the owner can remove an admin');
    }
  }

  await target.deleteOne();

  await logActivity({
    projectId,
    actorId: req.user._id,
    action: 'member:removed',
    meta: { userId, self: isSelf },
  });

  emitToProject(projectId, 'member:removed', { userId });

  res.status(200).json({
    success: true,
    message: isSelf ? 'You left the project' : 'Member removed',
    data: { userId },
  });
});

export default {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getMembers,
  addMember,
  removeMember,
};
