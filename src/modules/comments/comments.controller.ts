import { Request, Response } from 'express';
import prisma from '../../db/prisma';
import { sendSuccess } from '../../utils/responses';
import { createPaginationResult } from '../../utils/pagination';
import { AuthRequest } from '../../middleware/auth';
import { createCommentSchema } from './comments.schemas';
import { AppError } from '../../middleware/error';

export async function getComments(req: Request, res: Response): Promise<void> {
  const videoId = req.query.videoId as string;
  const page = parseInt(req.query.page as string) || 1;
  const pageSize = parseInt(req.query.pageSize as string) || 20;

  if (!videoId) {
    throw new AppError('MISSING_PARAMETER', 'videoId is required', 400);
  }

  const skip = (page - 1) * pageSize;

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { videoId },
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    }),
    prisma.comment.count({ where: { videoId } }),
  ]);

  const items = comments.map((c) => ({
    id: c.id,
    videoId: c.videoId,
    userId: c.userId,
    displayName: c.displayName || c.user?.displayName || 'Anonymous',
    text: c.text,
    createdAt: c.createdAt.toISOString(),
    user: c.user
      ? {
          id: c.user.id,
          displayName: c.user.displayName,
          avatarUrl: c.user.avatarUrl,
        }
      : null,
  }));

  const result = createPaginationResult(items, page, pageSize, total);
  sendSuccess(res, result);
}

export async function createComment(
  req: Request | AuthRequest,
  res: Response
): Promise<void> {
  const validated = createCommentSchema.parse(req.body);
  const userId = 'userId' in req ? req.userId : undefined;

  // Verify video exists
  const video = await prisma.video.findUnique({
    where: { id: validated.videoId },
  });

  if (!video) {
    throw new AppError('NOT_FOUND', 'Video not found', 404);
  }

  const comment = await prisma.comment.create({
    data: {
      videoId: validated.videoId,
      userId: userId || null,
      displayName: userId ? null : validated.displayName || 'Anonymous',
      text: validated.text,
    },
    include: {
      user: userId
        ? {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          }
        : false,
    },
  });

  sendSuccess(
    res,
    {
      id: comment.id,
      videoId: comment.videoId,
      userId: comment.userId,
      displayName: comment.displayName || comment.user?.displayName || 'Anonymous',
      text: comment.text,
      createdAt: comment.createdAt.toISOString(),
      user: comment.user
        ? {
            id: comment.user.id,
            displayName: comment.user.displayName,
            avatarUrl: comment.user.avatarUrl,
          }
        : null,
    },
    201
  );
}

