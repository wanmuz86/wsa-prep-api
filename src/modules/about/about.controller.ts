import { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { DATA_DIR } from '../../utils/filePaths';
import { sendSuccess } from '../../utils/responses';
import { getFullUrl } from '../../utils/urls';
import { AppError } from '../../middleware/error';
import etag from 'etag';

/**
 * @swagger
 * /api/about:
 *   get:
 *     summary: Load home/about page information
 *     tags: [About]
 *     security: []
 *     responses:
 *       200:
 *         description: About page data
 */
export async function getAbout(req: Request, res: Response): Promise<void> {
  const filePath = path.join(DATA_DIR, 'about.json');

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(content);

    // Convert image URLs to full URLs if data is an array
    const processedData = Array.isArray(data)
      ? data.map((item: { image_url?: string; [key: string]: unknown }) => ({
          ...item,
          image_url: getFullUrl(req, item.image_url),
        }))
      : data;

    // ETag caching (use original content for ETag to maintain cache consistency)
    const etagValue = etag(content);
    res.setHeader('ETag', etagValue);
    res.setHeader('Cache-Control', 'public, max-age=300');

    if (req.headers['if-none-match'] === etagValue) {
      res.status(304).end();
      return;
    }

    sendSuccess(res, processedData);
  } catch (err) {
    throw new AppError('NOT_FOUND', 'About data not found', 404);
  }
}

