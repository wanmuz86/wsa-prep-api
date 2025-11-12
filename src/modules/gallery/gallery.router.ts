import { Router } from 'express';
import { getGallery, trackView } from './gallery.controller';
import { optionalAuth } from '../../middleware/optionalAuth';

const router = Router();

router.get('/', optionalAuth, getGallery);
router.post('/:id/track-view', trackView);

export default router;

