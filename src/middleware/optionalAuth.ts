import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthRequest } from './auth';

export function optionalAuth(
  req: Request | AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwtSecret) as {
        userId: string;
        email: string;
        displayName: string;
      };
      (req as AuthRequest).userId = decoded.userId;
      (req as AuthRequest).user = {
        id: decoded.userId,
        email: decoded.email,
        displayName: decoded.displayName,
      };
    } catch {
      // Invalid token, continue as anonymous
    }
  }
  next();
}

