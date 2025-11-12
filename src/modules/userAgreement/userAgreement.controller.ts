import { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { DATA_DIR } from '../../utils/filePaths';
import { sendSuccess } from '../../utils/responses';
import { AppError } from '../../middleware/error';
import etag from 'etag';

/**
 * @swagger
 * /api/user-agreement:
 *   get:
 *     summary: Loads Terms of Use for WebView display
 *     tags: [User Agreement]
 *     security: []
 *     responses:
 *       200:
 *         description: User agreement content
 */
export async function getUserAgreement(
  req: Request,
  res: Response
): Promise<void> {
  const filePath = path.join(DATA_DIR, 'user_agreement.md');

  try {
    const content = await fs.readFile(filePath, 'utf-8');

    // ETag caching
    const etagValue = etag(content);
    res.setHeader('ETag', etagValue);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('Content-Type', 'text/markdown');

    if (req.headers['if-none-match'] === etagValue) {
      res.status(304).end();
      return;
    }

    sendSuccess(res, { content });
  } catch (err) {
    throw new AppError('NOT_FOUND', 'User agreement file not found', 404);
  }
}

