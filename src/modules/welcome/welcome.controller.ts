import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/responses';

export async function getWelcome(req: Request, res: Response): Promise<void> {
  sendSuccess(res, {
    video: '/animations/welcome.mov',
    resumeHint: 'arrow-bounce',
  });
}

