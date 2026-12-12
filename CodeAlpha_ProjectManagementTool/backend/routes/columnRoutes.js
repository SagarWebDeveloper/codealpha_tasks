import { Router } from 'express';
import { updateColumn, deleteColumn } from '../controllers/columnController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.put('/:id', updateColumn);
router.delete('/:id', deleteColumn);

export default router;
