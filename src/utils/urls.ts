import { Request } from 'express';

/**
 * Converts a relative path to a full URL using the request's protocol and host
 * @param req Express request object
 * @param path Relative path (e.g., "/public/images/photo.jpg")
 * @returns Full URL (e.g., "http://localhost:8081/public/images/photo.jpg")
 */
export function getFullUrl(req: Request, path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  // If already a full URL, return as is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // Get protocol and host from request
  const protocol = req.protocol;
  const host = req.get('host') || 'localhost:8081';
  
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  
  return `${protocol}://${host}${normalizedPath}`;
}



