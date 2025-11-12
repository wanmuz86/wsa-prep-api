// src/modules/files/files.controller.ts
import { Request, Response } from 'express';
import fs from 'fs/promises';
import fsc from 'fs'; // for createReadStream if you want streaming later
import path from 'path';
import { DATA_DIR, PUBLIC_DIR, isSafePath } from '../../utils/filePaths';
import { AppError } from '../../middleware/error';
import etag from 'etag';

/**
 * @swagger
 * /api/{path}:
 *   get:
 *     summary: Accesses resource files (text, images, JSON)
 *     tags: [Files]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: path
 *         required: true
 *         schema:
 *           type: string
 *         description: File path relative to data or public directory
 *     responses:
 *       200:
 *         description: File content
 *       404:
 *         description: File not found
 */
export async function serveFile(req: Request, res: Response): Promise<void> {
  // With router.get('/*path', ...), the wildcard is captured in req.params.path
  // In Express 5, the path parameter may be an array for multiple segments
  const pathParam = req.params.path;
  const raw = Array.isArray(pathParam) 
    ? pathParam.join('/') 
    : (pathParam as string) ?? '';
  const requestedPath = path.normalize(raw);

  // Skip if this looks like an API endpoint (no file extension and starts with known API paths)
  // This prevents the catch-all from matching API routes
  const knownApiPaths = ['users', 'diary', 'gallery', 'videos', 'comments', 'user-agreement', 'economy', 'welcome', 'about', 'media', 'downloads'];
  const firstSegment = requestedPath.split('/')[0];
  if (knownApiPaths.includes(firstSegment) && !path.extname(requestedPath)) {
    // This looks like an API endpoint, let it fall through to 404
    throw new AppError('NOT_FOUND', 'File not found', 404);
  }

  // Basic input guard
  if (requestedPath.includes('\0') || requestedPath.startsWith('~')) {
    throw new AppError('BAD_PATH', 'Invalid path', 400);
  }

  // Build absolute candidates under both whitelisted roots
  const dataAbs   = path.resolve(DATA_DIR, requestedPath);
  const publicAbs = path.resolve(PUBLIC_DIR, requestedPath);

  // Pick the first existing file among allowed roots
  let fullPath: string | null = null;
  let root: string | null = null;

  if (await existsFile(dataAbs)) {
    fullPath = dataAbs;
    root = DATA_DIR;
  } else if (await existsFile(publicAbs)) {
    fullPath = publicAbs;
    root = PUBLIC_DIR;
  }

  if (!fullPath || !root) {
    throw new AppError('NOT_FOUND', 'File not found', 404);
  }

  // Security: ensure the resolved absolute path is inside the chosen root
  if (!isSafePathAbsolute(fullPath, root)) {
    throw new AppError('FORBIDDEN', 'Path traversal not allowed', 403);
  }

  const content = await fs.readFile(fullPath);
  const stats = await fs.stat(fullPath);

  // ETag + caching
  const etagValue = etag(content); // strong etag based on content
  res.setHeader('ETag', etagValue);
  res.setHeader('Cache-Control', 'public, max-age=300');

  if (req.headers['if-none-match'] === etagValue) {
    res.status(304).end();
    return;
  }

  // Set CORS headers for file serving
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');

  // Content-Type
  const ext = path.extname(fullPath).toLowerCase();
  res.setHeader('Content-Type', contentType(ext));
  res.setHeader('Content-Length', String(stats.size));
  
  // Add Accept-Ranges for video files to support range requests
  if (ext === '.mp4' || ext === '.webm' || ext === '.ogg' || ext === '.mov') {
    res.setHeader('Accept-Ranges', 'bytes');
  }

  res.send(content);
}

// Helpers
async function existsFile(p: string): Promise<boolean> {
  try {
    const s = await fs.stat(p);
    return s.isFile();
  } catch {
    return false;
  }
}

function contentType(ext: string): string {
  const types: Record<string, string> = {
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.mov': 'video/quicktime',
    '.mp4': 'video/mp4',
    '.md': 'text/markdown; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
  };
  return types[ext] || 'application/octet-stream';
}

/**
 * Absolute path check.
 * If you already have isSafePath() in utils, either:
 *  - change that util to accept absolute path + root, OR
 *  - keep this local helper and adjust imports.
 */
function isSafePathAbsolute(absPath: string, rootDir: string): boolean {
  const root = path.resolve(rootDir);
  const abs  = path.resolve(absPath);
  return abs === root || abs.startsWith(root + path.sep);
}