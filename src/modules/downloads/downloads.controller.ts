import { Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import prisma from '../../db/prisma';
import {
  getGalleryDownloadPath,
  getVideoDownloadPath,
  STORAGE_PATHS,
} from '../../utils/filePaths';
import { sendSuccess } from '../../utils/responses';
import { getFullUrl } from '../../utils/urls';
import { AppError } from '../../middleware/error';
import { z } from 'zod';

const downloadGallerySchema = z.object({
  photoId: z.string().uuid(),
});

const downloadVideoSchema = z.object({
  videoId: z.string().uuid(),
});

export async function downloadGallery(
  req: Request,
  res: Response
): Promise<void> {
  const validated = downloadGallerySchema.parse(req.body);

  const photo = await prisma.photo.findUnique({
    where: { id: validated.photoId },
  });

  if (!photo) {
    throw new AppError('NOT_FOUND', 'Photo not found', 404);
  }

  // Ensure directory exists
  await fs.mkdir(STORAGE_PATHS.galleryDownloads, { recursive: true });

  // Extract filename from imageUrl or generate one
  const filename = path.basename(photo.imageUrl) || `${photo.id}.png`;
  const destPath = getGalleryDownloadPath(filename);

  // In a real app, you'd copy from the source location
  // For now, we'll just return the path
  const url = `/storage/downloads/ASEANGallery/${filename}`;

  sendSuccess(res, { url: getFullUrl(req, url), filename });
}

export async function downloadVideo(
  req: Request,
  res: Response
): Promise<void> {
  const validated = downloadVideoSchema.parse(req.body);

  const video = await prisma.video.findUnique({
    where: { id: validated.videoId },
  });

  if (!video) {
    throw new AppError('NOT_FOUND', 'Video not found', 404);
  }

  // Mock file size check (in real app, check actual file)
  const maxSize = 100 * 1024 * 1024; // 100MB
  // For demo, assume it's under limit

  // Ensure directory exists
  await fs.mkdir(STORAGE_PATHS.videoDownloads, { recursive: true });

  const filename = path.basename(video.videoUrl) || `${video.id}.mp4`;
  const destPath = getVideoDownloadPath(filename);

  const url = `/storage/downloads/ASEANVideos/${filename}`;

  sendSuccess(res, { url: getFullUrl(req, url), filename });
}

