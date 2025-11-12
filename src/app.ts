import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './middleware/error';
import { apiRateLimiter } from './middleware/rateLimit';
import logger from './middleware/logger';

// Routes
import authRouter from './modules/auth/auth.router';
import diaryRouter from './modules/diary/diary.router';
import galleryRouter from './modules/gallery/gallery.router';
import videosRouter from './modules/videos/videos.router';
import commentsRouter from './modules/comments/comments.router';
import filesRouter from './modules/files/files.router';
import userAgreementRouter from './modules/userAgreement/userAgreement.router';
import economyRouter from './modules/economy/economy.router';
import welcomeRouter from './modules/welcome/welcome.router';
import aboutRouter from './modules/about/about.router';
import mediaRouter from './modules/media/media.router';
import downloadsRouter from './modules/downloads/downloads.router';

// Swagger
import { setupSwagger } from './docs/openapi';

export function createApp(): Express {
  const app = express();

  // Security middleware - configure helmet to allow video playback
  app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false, // Allow embedding videos
  }));
  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );

  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Trust proxy for rate limiting
  app.set('trust proxy', 1);

  // Rate limiting
  app.use('/api', apiRateLimiter);

  // Request logging
  app.use((req, res, next) => {
    logger.info({ method: req.method, path: req.path }, 'Request');
    next();
  });

  // Health check
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Serve static files from public directory with CORS headers
  app.use('/public', (req, res, next) => {
    // Set CORS headers for static files
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }
    
    next();
  }, express.static('public', {
    setHeaders: (res, path) => {
      // Set proper content-type for videos
      if (path.endsWith('.mp4')) {
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Accept-Ranges', 'bytes');
      } else if (path.endsWith('.webm')) {
        res.setHeader('Content-Type', 'video/webm');
        res.setHeader('Accept-Ranges', 'bytes');
      } else if (path.endsWith('.ogg')) {
        res.setHeader('Content-Type', 'video/ogg');
        res.setHeader('Accept-Ranges', 'bytes');
      }
    }
  }));

  // API routes
  app.use('/api/users', authRouter);
  app.use('/api/diary', diaryRouter);
  app.use('/api/gallery', galleryRouter);
  app.use('/api/videos', videosRouter);
  app.use('/api/comments', commentsRouter);
  app.use('/api/user-agreement', userAgreementRouter);
  app.use('/api/economy', economyRouter);
  app.use('/api/welcome', welcomeRouter);
  app.use('/api/about', aboutRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/downloads', downloadsRouter);
  app.use('/api', filesRouter); // Generic file serving (must be last)

  // Swagger documentation
  setupSwagger(app);

  // Error handling (must be last)
  app.use(errorHandler);

  return app;
}

