import { Router } from 'express';
import { getDiaries, updateCollection, getCollection } from './diary.controller';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.get('/', getDiaries);
router.put('/collection', authenticateToken, updateCollection);
router.get('/collection', authenticateToken, getCollection);

export default router;

