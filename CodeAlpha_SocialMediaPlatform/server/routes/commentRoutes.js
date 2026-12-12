import { Router } from 'express';
import { param } from 'express-validator';
import { deleteComment } from '../controllers/commentController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.delete('/:id', protect, param('id').isMongoId(), validate, deleteComment);

export default router;
