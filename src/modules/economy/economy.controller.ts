import { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { DATA_DIR } from '../../utils/filePaths';
import { sendSuccess } from '../../utils/responses';
import { AppError } from '../../middleware/error';
import etag from 'etag';

interface EconomyData {
  countries: Array<{
    name: string;
    gdp: number;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

/**
 * @swagger
 * /api/economy:
 *   get:
 *     summary: Load economy information
 *     tags: [Economy]
 *     security: []
 *     responses:
 *       200:
 *         description: Economy data
 */
export async function getEconomy(req: Request, res: Response): Promise<void> {
  const filePath = path.join(DATA_DIR, 'economy.json');

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const data: EconomyData = JSON.parse(content);

    // Compute top 3 GDP
    const sorted = [...(data.countries || [])].sort((a, b) => b.gdp - a.gdp);
    const top3GDP = sorted.slice(0, 3).map((c) => ({
      name: c.name,
      gdp: c.gdp,
    }));

    const result = {
      ...data,
      top3GDP,
    };

    // ETag caching
    const etagValue = etag(JSON.stringify(result));
    res.setHeader('ETag', etagValue);
    res.setHeader('Cache-Control', 'public, max-age=300');

    if (req.headers['if-none-match'] === etagValue) {
      res.status(304).end();
      return;
    }

    sendSuccess(res, result);
  } catch (err) {
    throw new AppError('NOT_FOUND', 'Economy data not found', 404);
  }
}

