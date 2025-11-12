import { Request, Response } from 'express';
import crypto from 'crypto';
import prisma from '../../db/prisma';
import { sendSuccess } from '../../utils/responses';
import { createPaginationResult } from '../../utils/pagination';
import { getFullUrl } from '../../utils/urls';
import { AuthRequest } from '../../middleware/auth';
import etag from 'etag';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * @swagger
 * /api/videos:
 *   get:
 *     summary: Load videos information. If token exists, returns if video is favorited
 *     tags: [Videos]
 *     security: []
 *     parameters:
 *       - in: header
 *         name: Authorization
 *         schema:
 *           type: string
 *         description: Optional Bearer token
 *     responses:
 *       200:
 *         description: Videos list
 */
export async function getVideos(req: Request | AuthRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 12;
  const sort = (req.query.sort as string) || 'timestamp';
  const order = (req.query.order as string) || 'desc';
  const q = req.query.q as string | undefined;
  const userId = (req as AuthRequest).userId;

  const skip = (page - 1) * pageSize;

  const where: {
    OR?: Array<{ title?: { contains: string }; description?: { contains: string } }>;
  } = {};

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const orderBy: Record<string, string> = {};
  if (sort === 'views') {
    orderBy.views = order;
  } else if (sort === 'duration') {
    orderBy.durationSeconds = order;
  } else {
    orderBy.timestamp = order;
  }

  const [videos, total] = await Promise.all([
    prisma.video.findMany({
      where,
      skip,
      take: pageSize,
      orderBy,
    }),
    prisma.video.count({ where }),
  ]);

  // Get favorite IDs if user is authenticated
  let favoriteVideoIds: string[] = [];
  if (userId) {
    const favorites = await prisma.favorite.findMany({
      where: {
        userId,
        entityType: 'video',
        entityId: { in: videos.map(v => v.id) },
      },
      select: { entityId: true },
    });
    favoriteVideoIds = favorites.map(f => f.entityId);
  }

  const items = videos.map((v) => ({
    id: v.id,
    title: v.title,
    duration: v.durationSeconds,
    duration_formatted: formatDuration(v.durationSeconds),
    video_url: getFullUrl(req, v.videoUrl),
    thumbnail_url: getFullUrl(req, v.thumbnailUrl),
    views: v.views,
    timestamp: v.timestamp.toISOString(),
    description: v.description,
    isLiked: userId ? favoriteVideoIds.includes(v.id) : false,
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

  const existingEvent = await prisma.viewEvent.findFirst({
    where: {
      entityType: 'video',
      entityId: id,
      ipHash,
      createdAt: {
        gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
      },
    },
  });

  if (!existingEvent) {
    await prisma.viewEvent.create({
      data: {
        entityType: 'video',
        entityId: id,
        ipHash,
      },
    });
  }

  const video = await prisma.video.update({
    where: { id },
    data: {
      views: {
        increment: existingEvent ? 0 : 1,
      },
    },
  });

  sendSuccess(res, { views: video.views });
}

