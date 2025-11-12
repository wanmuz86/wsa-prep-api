import path from 'path';
import { randomUUID } from 'crypto';

const rootDir = process.cwd();

export const DATA_DIR = path.join(rootDir, 'data');
export const PUBLIC_DIR = path.join(rootDir, 'public');
export const STORAGE_DIR = path.join(rootDir, 'storage');

export const STORAGE_PATHS = {
  annotated: path.join(STORAGE_DIR, 'media', 'annotated'),
  annotatedFrames: path.join(STORAGE_DIR, 'media', 'annotated_frames'),
  galleryDownloads: path.join(STORAGE_DIR, 'downloads', 'ASEANGallery'),
  videoDownloads: path.join(STORAGE_DIR, 'downloads', 'ASEANVideos'),
};

export function getAnnotatedPath(): string {
  return path.join(STORAGE_PATHS.annotated, `${randomUUID()}.png`);
}

export function getAnnotatedFramePath(): string {
  return path.join(STORAGE_PATHS.annotatedFrames, `${randomUUID()}.png`);
}

export function getGalleryDownloadPath(filename: string): string {
  return path.join(STORAGE_PATHS.galleryDownloads, filename);
}

export function getVideoDownloadPath(filename: string): string {
  return path.join(STORAGE_PATHS.videoDownloads, filename);
}

export function isSafePath(filePath: string, allowedDir: string): boolean {
  const resolved = path.resolve(allowedDir, filePath);
  return resolved.startsWith(path.resolve(allowedDir));
}

