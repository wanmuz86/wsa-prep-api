import { Router } from 'express';
import { getVideos, trackView } from './videos.controller';
import { optionalAuth } from '../../middleware/optionalAuth';

const router = Router();

router.get('/', optionalAuth, getVideos);
router.post('/:id/track-view', trackView);

export default router;

