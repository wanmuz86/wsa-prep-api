// src/modules/files/files.router.ts
import { Router } from 'express';
import { serveFile } from './files.controller';

const router = Router();

// Put specific API routes above (e.g. /gallery, /videos, etc.)

// Catch-all: matches any path after /api
// In Express 5, wildcard must have a named parameter: /*paramName
router.get('/*path', serveFile);

export default router;