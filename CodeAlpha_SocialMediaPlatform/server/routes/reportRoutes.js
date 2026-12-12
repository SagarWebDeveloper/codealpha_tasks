import { Router } from 'express';
import { body } from 'express-validator';
import { createReport } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  body('reason').isIn(['spam', 'harassment', 'hate', 'misinformation', 'nudity', 'other']),
  body('details').optional().trim().isLength({ max: 500 }),
  validate,
  createReport,
);

export default router;
