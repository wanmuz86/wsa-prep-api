import { Router } from 'express';
import { uploadAnnotated, uploadAnnotatedFrame } from './media.controller';

const router = Router();

router.post('/annotated', uploadAnnotated);
router.post('/annotated-frame', uploadAnnotatedFrame);

export default router;

