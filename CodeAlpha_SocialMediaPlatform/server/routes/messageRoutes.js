import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  markConversationRead,
  getUnreadCount,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.use(protect);

router.get('/unread-count', getUnreadCount);
router.get('/conversations', getConversations);
router.post(
  '/conversations',
  body('recipientId').isMongoId().withMessage('Invalid recipient'),
  validate,
  getOrCreateConversation,
);
router.get('/conversations/:id/messages', param('id').isMongoId(), validate, getMessages);
router.post(
  '/conversations/:id/messages',
  writeLimiter,
  param('id').isMongoId(),
  body('text').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be 1-2000 characters'),
  validate,
  sendMessage,
);
router.put('/conversations/:id/read', param('id').isMongoId(), validate, markConversationRead);

export default router;
