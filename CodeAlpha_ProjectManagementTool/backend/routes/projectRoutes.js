import { Router } from 'express';
import { body } from 'express-validator';
import {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getMembers,
  addMember,
  removeMember,
} from '../controllers/projectController.js';
import { getColumns, createColumn } from '../controllers/columnController.js';
import { getProjectTasks } from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', listProjects);
router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Project name is required')],
  validate,
  createProject
);

router.get('/:id', getProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

router.get('/:id/members', getMembers);
router.post(
  '/:id/members',
  [body('usernameOrEmail').trim().notEmpty().withMessage('Username or email is required')],
  validate,
  addMember
);
router.delete('/:id/members/:userId', removeMember);

router.get('/:id/columns', getColumns);
router.post(
  '/:id/columns',
  [body('title').trim().notEmpty().withMessage('Column title is required')],
  validate,
  createColumn
);

router.get('/:id/tasks', getProjectTasks);

export default router;
