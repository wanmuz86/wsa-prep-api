import { Router } from 'express';
import { getWelcome } from './welcome.controller';

const router = Router();

router.get('/', getWelcome);

export default router;

