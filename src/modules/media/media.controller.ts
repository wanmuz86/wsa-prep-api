import { Request, Response } from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import path from 'path';
import {
  getAnnotatedPath,
  getAnnotatedFramePath,
  STORAGE_PATHS,
} from '../../utils/filePaths';
import { sendSuccess } from '../../utils/responses';
import { getFullUrl } from '../../utils/urls';
import { AppError } from '../../middleware/error';

// Configure multer for PNG only, max 10MB
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const isFrame = req.path.includes('annotated-frame');
    const dest = isFrame ? STORAGE_PATHS.annotatedFrames : STORAGE_PATHS.annotated;
    await fs.mkdir(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    if (ext !== '.png') {
      cb(new Error('Only PNG files are allowed'), '');
      return;
    }
    const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
    cb(null, filename);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'image/png') {
      cb(null, true);
    } else {
      cb(new AppError('INVALID_FILE_TYPE', 'Only PNG files are allowed', 400));
    }
  },
});

export const uploadAnnotated = [
  upload.single('file'),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError('MISSING_FILE', 'File is required', 400);
    }

    const url = `/storage/media/annotated/${req.file.filename}`;
    sendSuccess(res, { url: getFullUrl(req, url) }, 201);
  },
];

export const uploadAnnotatedFrame = [
  upload.single('file'),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError('MISSING_FILE', 'File is required', 400);
    }

    const url = `/storage/media/annotated_frames/${req.file.filename}`;
    sendSuccess(res, { url: getFullUrl(req, url) }, 201);
  },
];

