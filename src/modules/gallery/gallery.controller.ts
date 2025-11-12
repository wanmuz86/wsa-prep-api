import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../../db/prisma';
import { sendSuccess } from '../../utils/responses';
import { createPaginationResult } from '../../utils/pagination';
import { getFullUrl } from '../../utils/urls';
import { AuthRequest } from '../../middleware/auth';
import etag from 'etag';

/**
 * @swagger
 * /api/gallery:
 *   get:
 *     summary: Load gallery information. If token exists, returns if photo is favorited
 *     tags: [Gallery]
 *     security: []
 *     parameters:
 *       - in: header
 *         name: Authorization
 *         schema:
 *           type: string
 *         description: Optional Bearer token
 *     responses:
 *       200:
 *         description: Gallery photos list
 */
export async function getGallery(req: Request | AuthRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 12;
  const sort = (req.query.sort as string) || 'timestamp';
  const order = (req.query.order as string) || 'desc';
  const uploader = req.query.uploader as string | undefined;
  const q = req.query.q as string | undefined;
  const userId = (req as AuthRequest).userId;

  const skip = (page - 1) * pageSize;

  const where: {
    uploader?: string;
    OR?: Array<{ caption?: { contains: string }; uploader?: { contains: string } }>;
  } = {};

  if (uploader) {
    where.uploader = uploader;
  }

  if (q) {
    where.OR = [
      { caption: { contains: q } },
      { uploader: { contains: q } },
    ];
  }

  const orderBy: Record<string, string> = {};
  if (sort === 'views') {
    orderBy.views = order;
  } else if (sort === 'popularity') {
    orderBy.popularity = order;
  } else {
    orderBy.timestamp = order;
  }

  const [photos, total] = await Promise.all([
    prisma.photo.findMany({
      where,
      skip,
      take: pageSize,
      orderBy,
    }),
    prisma.photo.count({ where }),
  ]);

  // Get favorite IDs if user is authenticated
  let favoritePhotoIds: string[] = [];
  if (userId) {
    const photoIds = photos.map(p => p.id);
    const favorites = await prisma.favorite.findMany({
      where: {
        userId,
        entityType: 'photo',
        entityId: { in: photoIds },
      },
      select: { entityId: true },
    });
    favoritePhotoIds = favorites.map(f => f.entityId);
    console.log(`[Gallery] userId=${userId}, checking ${photoIds.length} photos, found ${favoritePhotoIds.length} favorites:`, favoritePhotoIds);
  }

  const items = photos.map((p) => ({
    id: p.id,
    caption: p.caption,
    uploader: p.uploader,
    image_url: getFullUrl(req, p.imageUrl),
    views: p.views,
    popularity: p.popularity,
    timestamp: p.timestamp.toISOString(),
    isLiked: userId ? favoritePhotoIds.includes(p.id) : false,
  }));

  const result = createPaginationResult(items, page, pageSize, total);

  // ETag caching - only for anonymous users to avoid stale isLiked data
  if (!userId) {
    const etagValue = etag(JSON.stringify(result));
    res.setHeader('ETag', etagValue);
    res.setHeader('Cache-Control', 'public, max-age=300');

    if (req.headers['if-none-match'] === etagValue) {
      res.status(304).end();
      return;
    }
  } else {
    // For authenticated users, disable caching to ensure fresh isLiked data
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  }

  sendSuccess(res, result);
}

export async function trackView(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const ip = req.ip || 'unknown';
  const ipHash = crypto.createHash('sha256').update(ip).digest('hex');

  // Check if view event already exists (deduplication)
  const existingEvent = await prisma.viewEvent.findFirst({
    where: {
      entityType: 'photo',
      entityId: id,
      ipHash,
      createdAt: {
        gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
      },
    },
  });

  if (!existingEvent) {
    await prisma.viewEvent.create({
      data: {
        entityType: 'photo',
        entityId: id,
        ipHash,
      },
    });
  }

  const photo = await prisma.photo.update({
    where: { id },
    data: {
      views: {
        increment: existingEvent ? 0 : 1,
      },
    },
  });

  sendSuccess(res, { views: photo.views });
}

