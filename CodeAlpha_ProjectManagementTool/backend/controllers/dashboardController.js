import ProjectMember from '../models/ProjectMember.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import asyncHandler from '../utils/asyncHandler.js';

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const myTasks = asyncHandler(async (req, res) => {
  const memberships = await ProjectMember.find({ userId: req.user._id }).select('projectId');
  const projectIds = memberships.map((m) => m.projectId);

  const tasks = await Task.find({
    projectId: { $in: projectIds },
    assignees: req.user._id,
  })
    .populate('projectId', 'name color')
    .populate('columnId', 'title order')
    .populate('assignees', 'username name avatarUrl')
    .sort({ dueDate: 1, createdAt: -1 })
    .limit(500);

  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const open = tasks.filter((t) => !t.completedAt);
  const overdue = open.filter((t) => t.dueDate && new Date(t.dueDate) < today);
  const dueToday = open.filter(
    (t) => t.dueDate && new Date(t.dueDate) >= today && new Date(t.dueDate) < tomorrow
  );
  const upcoming = open.filter((t) => t.dueDate && new Date(t.dueDate) >= tomorrow);
  const completed = tasks.filter((t) => t.completedAt);

  res.status(200).json({
    success: true,
    message: 'My tasks',
    data: {
      tasks,
      summary: {
        total: tasks.length,
        open: open.length,
        overdue: overdue.length,
        dueToday: dueToday.length,
        upcoming: upcoming.length,
        completed: completed.length,
      },
      overdue,
      dueToday,
      upcoming,
    },
  });
});

export const activityFeed = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const memberships = await ProjectMember.find({ userId: req.user._id }).select('projectId');
  const projectIds = memberships.map((m) => m.projectId);

  const filter = { projectId: { $in: projectIds } };

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actorId', 'username name avatarUrl')
      .populate('projectId', 'name color'),
    Activity.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Activity',
    data: { items, total, page, pages: Math.ceil(total / limit) || 1 },
  });
});

export default { myTasks, activityFeed };
