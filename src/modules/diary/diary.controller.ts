import { Request, Response } from 'express';
import prisma from '../../db/prisma';
import { sendSuccess } from '../../utils/responses';
import { createPaginationResult } from '../../utils/pagination';
import { getFullUrl } from '../../utils/urls';
import { AuthRequest } from '../../middleware/auth';
import { AppError } from '../../middleware/error';
import { collectionSchema } from './diary.schemas';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export async function getDiaries(req: Request, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 12;
  const q = (req.query.q as string) || '';
  const sort = (req.query.sort as string) || 'date';
  const order = (req.query.order as string) || 'desc';

  const skip = (page - 1) * pageSize;

  const where: {
    OR?: Array<{ title?: { contains: string }; publisher?: { contains: string } }>;
  } = {};

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { publisher: { contains: q } },
    ];
  }

  const orderBy: Record<string, string> = {};
  if (sort === 'date') {
    orderBy.date = order;
  } else if (sort === 'title') {
    orderBy.title = order;
  } else if (sort === 'publisher') {
    orderBy.publisher = order;
  }

  const [diaries, total] = await Promise.all([
    prisma.diary.findMany({
      where,
      skip,
      take: pageSize,
      orderBy,
    }),
    prisma.diary.count({ where }),
  ]);

  const result = createPaginationResult(
    diaries.map((d) => ({
      id: d.id,
      title: d.title,
      publisher: d.publisher,
      date: d.date.toISOString(),
      thumbnailUrl: getFullUrl(req, d.thumbnailUrl),
      excerpt: d.excerpt,
      contentUrl: getFullUrl(req, d.contentUrl),
    })),
    page,
    pageSize,
    total
  );

  sendSuccess(res, result);
}

/**
 * @swagger
 * /api/diary/collection:
 *   put:
 *     summary: Adds/removes video/gallery from favorites
 *     description: Requires Bearer token authentication. Use the Authorize button to set your token.
 *     tags: [Collection]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - entityType
 *               - entityId
 *               - action
 *             properties:
 *               entityType:
 *                 type: string
 *                 enum: [video, photo]
 *                 example: video
 *               entityId:
 *                 type: string
 *                 example: "1"
 *               action:
 *                 type: string
 *                 enum: [add, remove]
 *                 example: add
 *           examples:
 *             addVideo:
 *               value:
 *                 entityType: video
 *                 entityId: "1"
 *                 action: add
 *             removePhoto:
 *               value:
 *                 entityType: photo
 *                 entityId: "2"
 *                 action: remove
 *     responses:
 *       200:
 *         description: Favorite updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     count:
 *                       type: number
 *                       example: 5
 *       401:
 *         description: Unauthorized - Bearer token required or invalid
 */
export async function updateCollection(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const validated = collectionSchema.parse(req.body);
  const userId = req.userId!;

  // Verify entity exists
  if (validated.entityType === 'video') {
    const video = await prisma.video.findUnique({
      where: { id: validated.entityId },
    });
    if (!video) {
      throw new AppError('NOT_FOUND', 'Video not found', 404);
    }
  } else if (validated.entityType === 'photo') {
    const photo = await prisma.photo.findUnique({
      where: { id: validated.entityId },
    });
    if (!photo) {
      throw new AppError('NOT_FOUND', 'Photo not found', 404);
    }
  }

  if (validated.action === 'add') {
    const favorite = await prisma.favorite.upsert({
      where: {
        userId_entityType_entityId: {
          userId,
          entityType: validated.entityType,
          entityId: validated.entityId,
        },
      },
      create: {
        userId,
        entityType: validated.entityType,
        entityId: validated.entityId,
      },
      update: {},
    });
    console.log(`[Collection] Added favorite: userId=${userId}, entityType=${validated.entityType}, entityId=${validated.entityId}, favoriteId=${favorite.id}`);
  } else {
    const deleted = await prisma.favorite.deleteMany({
      where: {
        userId,
        entityType: validated.entityType,
        entityId: validated.entityId,
      },
    });
    console.log(`[Collection] Removed favorite: userId=${userId}, entityType=${validated.entityType}, entityId=${validated.entityId}, deleted=${deleted.count}`);
  }

  const count = await prisma.favorite.count({
    where: { userId },
  });

  sendSuccess(res, { count });
}

/**
 * @swagger
 * /api/diary/collection:
 *   get:
 *     summary: Returns all user favorites
 *     description: Requires Bearer token authentication. Use the Authorize button to set your token.
 *     tags: [Collection]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User favorites
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *       401:
 *         description: Unauthorized - Bearer token required or invalid
 */
export async function getCollection(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const userId = req.userId!;

  const favorites = await prisma.favorite.findMany({
    where: { userId },
    orderBy: {
      createdAt: 'desc',
    },
  });

  // Group favorites by type and fetch entities
  const videoIds = favorites.filter(f => f.entityType === 'video').map(f => f.entityId);
  const photoIds = favorites.filter(f => f.entityType === 'photo').map(f => f.entityId);

  const [videos, photos] = await Promise.all([
    videoIds.length > 0
      ? prisma.video.findMany({
          where: { id: { in: videoIds } },
        })
      : [],
    photoIds.length > 0
      ? prisma.photo.findMany({
          where: { id: { in: photoIds } },
        })
      : [],
  ]);

  // Create maps for quick lookup
  const videoMap = new Map(videos.map(v => [v.id, v]));
  const photoMap = new Map(photos.map(p => [p.id, p]));

  // Build items array maintaining order
  const items = favorites.map((f) => {
    if (f.entityType === 'video') {
      const video = videoMap.get(f.entityId);
      if (!video) return null;
      return {
        type: 'video',
        id: video.id,
        title: video.title,
        duration: video.durationSeconds,
        duration_formatted: formatDuration(video.durationSeconds),
        video_url: getFullUrl(req, video.videoUrl),
        thumbnail_url: getFullUrl(req, video.thumbnailUrl),
        views: video.views,
        timestamp: video.timestamp.toISOString(),
        description: video.description,
      };
    } else if (f.entityType === 'photo') {
      const photo = photoMap.get(f.entityId);
      if (!photo) return null;
      return {
        type: 'photo',
        id: photo.id,
        caption: photo.caption,
        uploader: photo.uploader,
        image_url: getFullUrl(req, photo.imageUrl),
        views: photo.views,
        popularity: photo.popularity,
        timestamp: photo.timestamp.toISOString(),
      };
    }
    return null;
  }).filter(item => item !== null);

  sendSuccess(res, { items });
}

