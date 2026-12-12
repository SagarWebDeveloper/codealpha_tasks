import { Router } from 'express';
import { myTasks, activityFeed } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/my-tasks', myTasks);
router.get('/activity', activityFeed);

export default router;
