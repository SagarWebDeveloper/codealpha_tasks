import { Router } from 'express';
import { body } from 'express-validator';
import {
  getProjectTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getComments,
  addComment,
} from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.post(
  '/',
  [
    body('projectId').notEmpty().withMessage('projectId is required'),
    body('columnId').notEmpty().withMessage('columnId is required'),
    body('title').trim().notEmpty().withMessage('Task title is required'),
  ],
  validate,
  createTask
);

router.get('/:id', getTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

router.get('/:id/comments', getComments);
router.post(
  '/:id/comments',
  [body('text').trim().notEmpty().withMessage('Comment text is required')],
  validate,
  addComment
);

export default router;
