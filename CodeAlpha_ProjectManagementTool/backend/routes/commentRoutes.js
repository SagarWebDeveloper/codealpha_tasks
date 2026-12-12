import { Router } from 'express';
import { deleteComment } from '../controllers/taskController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.delete('/:id', deleteComment);

export default router;
