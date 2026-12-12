import { Router } from 'express';
import { param } from 'express-validator';
import {
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  deleteNotification,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', listNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', markAllRead);
router.put('/:id/read', param('id').isMongoId(), validate, markRead);
router.delete('/:id', param('id').isMongoId(), validate, deleteNotification);

export default router;
