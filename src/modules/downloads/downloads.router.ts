import { Router } from 'express';
import { downloadGallery, downloadVideo } from './downloads.controller';

const router = Router();

router.post('/gallery', downloadGallery);
router.post('/video', downloadVideo);

export default router;

