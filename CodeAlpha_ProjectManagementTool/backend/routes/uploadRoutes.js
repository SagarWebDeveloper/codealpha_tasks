import { Router } from 'express';
import { uploadFile } from '../controllers/uploadController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.post('/', upload.single('file'), uploadFile);

export default router;
