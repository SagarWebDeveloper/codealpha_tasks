import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';
import Project from './models/Project.js';
import ProjectMember from './models/ProjectMember.js';
import Column from './models/Column.js';
import Task from './models/Task.js';
import Comment from './models/Comment.js';
import Activity from './models/Activity.js';
import Notification from './models/Notification.js';

const DEMO_PASSWORD = 'password123';

const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const run = async () => {
  await connectDB();

  const force =
    process.argv.includes('--force') || String(process.env.SEED_FORCE).toLowerCase() === 'true';

  if (process.env.NODE_ENV === 'production' && !force) {
    console.error(
      'Refusing to seed with NODE_ENV=production. Set SEED_FORCE=true only if you really mean it.'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  const existingUsers = await User.estimatedDocumentCount();
  if (existingUsers > 0 && !force) {
    console.error(
      [
        '',
        'This database already contains data, and seeding would delete every user,',
        'project, column, task, comment, activity and notification in it.',
        '',
        'Refusing to continue. To reset it anyway, run one of:',
        '  npm run seed:force              (from the repo root)',
        '  SEED_FORCE=true npm run seed    (works anywhere)',
        '',
        'Or point MONGODB_URI at an empty database.',
        '',
      ].join('\n')
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    ProjectMember.deleteMany({}),
    Column.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Activity.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log('Creating demo users...');
  const [alice, bob, carol, dave] = await User.create([
    {
      username: 'alice',
      email: 'alice@example.com',
      name: 'Alice Johnson',
      passwordHash,
      avatarUrl: '',
    },
    {
      username: 'bob',
      email: 'bob@example.com',
      name: 'Bob Smith',
      passwordHash,
      avatarUrl: '',
    },
    {
      username: 'carol',
      email: 'carol@example.com',
      name: 'Carol Williams',
      passwordHash,
      avatarUrl: '',
    },
    {
      username: 'dave',
      email: 'dave@example.com',
      name: 'Dave Brown',
      passwordHash,
      avatarUrl: '',
    },
  ]);

  console.log('Creating project...');
  const project = await Project.create({
    name: 'CodeAlpha Website Redesign',
    description:
      'A collaborative redesign of the CodeAlpha marketing website including new landing pages, design system and content refresh.',
    color: '#6366f1',
    ownerId: alice._id,
  });

  await ProjectMember.create([
    { projectId: project._id, userId: alice._id, role: 'owner' },
    { projectId: project._id, userId: bob._id, role: 'admin' },
    { projectId: project._id, userId: carol._id, role: 'member' },
    { projectId: project._id, userId: dave._id, role: 'member' },
  ]);

  console.log('Creating columns...');
  const columnDefs = ['To Do', 'In Progress', 'Review', 'Done'];
  const columns = await Column.insertMany(
    columnDefs.map((title, index) => ({
      projectId: project._id,
      title,
      order: index,
    }))
  );
  const [todo, inProgress, review, done] = columns;

  console.log('Creating tasks...');
  const taskDefs = [
    {
      columnId: todo._id,
      title: 'Design new homepage hero section',
      description:
        'Create high-fidelity mockups for the homepage hero including headline, sub-copy and primary call-to-action buttons.',
      assignees: [alice._id, carol._id],
      priority: 'high',
      dueDate: daysFromNow(3),
      labels: ['design', 'homepage'],
      checklist: [
        { text: 'Wireframe hero layout', done: true },
        { text: 'Pick typography', done: true },
        { text: 'High fidelity mockup', done: false },
      ],
      createdById: alice._id,
      order: 0,
    },
    {
      columnId: todo._id,
      title: 'Write launch announcement blog post',
      description: 'Draft a 600 word blog post announcing the redesigned website.',
      assignees: [dave._id],
      priority: 'medium',
      dueDate: daysFromNow(7),
      labels: ['content'],
      checklist: [{ text: 'Outline', done: false }],
      createdById: bob._id,
      order: 1,
    },
    {
      columnId: todo._id,
      title: 'Set up analytics tracking',
      description: 'Add GA4 and event tracking for CTA clicks.',
      assignees: [bob._id],
      priority: 'urgent',
      dueDate: daysFromNow(-1),
      labels: ['analytics', 'engineering'],
      checklist: [],
      createdById: alice._id,
      order: 2,
    },
    {
      columnId: inProgress._id,
      title: 'Build responsive navigation bar',
      description: 'Implement the new navigation with mobile menu and dark mode toggle.',
      assignees: [bob._id, alice._id],
      priority: 'high',
      dueDate: daysFromNow(2),
      labels: ['engineering', 'frontend'],
      checklist: [
        { text: 'Desktop layout', done: true },
        { text: 'Mobile menu', done: false },
      ],
      createdById: bob._id,
      order: 0,
    },
    {
      columnId: inProgress._id,
      title: 'Create reusable button component',
      description: 'Build primary, secondary and ghost button variants.',
      assignees: [carol._id],
      priority: 'medium',
      dueDate: daysFromNow(4),
      labels: ['design-system'],
      checklist: [],
      createdById: alice._id,
      order: 1,
    },
    {
      columnId: review._id,
      title: 'Pricing page content review',
      description: 'Review pricing tiers copy and ensure consistency with brand voice.',
      assignees: [dave._id, carol._id],
      priority: 'low',
      dueDate: daysFromNow(1),
      labels: ['content', 'review'],
      checklist: [{ text: 'Check tier names', done: true }],
      createdById: dave._id,
      order: 0,
    },
    {
      columnId: done._id,
      title: 'Define brand color palette',
      description: 'Finalize primary, accent and neutral colors for the design system.',
      assignees: [alice._id],
      priority: 'medium',
      dueDate: daysFromNow(-5),
      labels: ['design'],
      checklist: [],
      createdById: alice._id,
      order: 0,
      completedAt: daysFromNow(-4),
    },
    {
      columnId: done._id,
      title: 'Audit existing site content',
      description: 'List all pages and note which content needs updating.',
      assignees: [dave._id],
      priority: 'low',
      dueDate: daysFromNow(-7),
      labels: ['content'],
      checklist: [],
      createdById: alice._id,
      order: 1,
      completedAt: daysFromNow(-6),
    },
  ];

  const tasks = await Task.insertMany(
    taskDefs.map((task) => ({ ...task, projectId: project._id }))
  );

  const heroTask = tasks[0];
  const navTask = tasks[3];
  const pricingTask = tasks[5];

  console.log('Creating comments and activity...');
  await Comment.create([
    {
      taskId: heroTask._id,
      authorId: alice._id,
      text: 'Love the direction so far! @carol can you try a bolder headline weight?',
    },
    {
      taskId: heroTask._id,
      authorId: carol._id,
      text: 'Sure, I will share two variations this afternoon.',
    },
    {
      taskId: navTask._id,
      authorId: bob._id,
      text: 'Mobile menu is wired up, just polishing the animation timing.',
    },
  ]);

  await Activity.create([
    {
      projectId: project._id,
      actorId: alice._id,
      action: 'project:created',
      meta: { name: project.name },
    },
    {
      projectId: project._id,
      taskId: heroTask._id,
      actorId: alice._id,
      action: 'task:created',
      meta: { title: heroTask.title },
    },
    {
      projectId: project._id,
      taskId: heroTask._id,
      actorId: alice._id,
      action: 'comment:added',
      meta: { title: heroTask.title },
    },
    {
      projectId: project._id,
      taskId: tasks[6]._id,
      actorId: alice._id,
      action: 'task:completed',
      meta: { title: tasks[6].title },
    },
  ]);

  console.log('Creating notifications...');
  await Notification.create([
    {
      recipientId: bob._id,
      actorId: alice._id,
      type: 'task_assigned',
      projectId: project._id,
      taskId: navTask._id,
      read: false,
    },
    {
      recipientId: carol._id,
      actorId: alice._id,
      type: 'mention',
      projectId: project._id,
      taskId: heroTask._id,
      read: false,
    },
    {
      recipientId: dave._id,
      actorId: carol._id,
      type: 'comment_added',
      projectId: project._id,
      taskId: pricingTask._id,
      read: true,
    },
  ]);

  console.log('\nSeed complete!');
  console.log('--------------------------------------------');
  console.log('Demo accounts (password for all):', DEMO_PASSWORD);
  console.log('  alice@example.com  (owner)');
  console.log('  bob@example.com    (admin)');
  console.log('  carol@example.com  (member)');
  console.log('  dave@example.com   (member)');
  console.log('--------------------------------------------\n');

  await mongoose.disconnect();
  process.exit(0);
};

run().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect();
  process.exit(1);
});
