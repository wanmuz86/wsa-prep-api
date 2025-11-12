import { Router } from 'express';
import { getEconomy } from './economy.controller';

const router = Router();

router.get('/', getEconomy);

export default router;

