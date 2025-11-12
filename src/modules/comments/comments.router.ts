import { Router } from 'express';
import { getComments, createComment } from './comments.controller';
import { optionalAuth } from '../../middleware/optionalAuth';

const router = Router();

router.get('/', getComments);
router.post('/', optionalAuth, createComment);

export default router;

