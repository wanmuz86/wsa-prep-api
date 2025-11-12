import { Router } from 'express';
import { getUserAgreement } from './userAgreement.controller';

const router = Router();

router.get('/', getUserAgreement);

export default router;

