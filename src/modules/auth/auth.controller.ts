import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../db/prisma';
import { env } from '../../config/env';
import { sendSuccess, sendError } from '../../utils/responses';
import { signInSchema } from './auth.schemas';
import { AppError } from '../../middleware/error';

/**
 * @swagger
 * /api/users/signin:
 *   post:
 *     summary: Authenticates user; returns auth_token
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: demo@asean2025.org
 *               password:
 *                 type: string
 *                 example: Demo2025!
 *     responses:
 *       200:
 *         description: Successful sign in
 */
export async function signIn(req: Request, res: Response): Promise<void> {
  const validated = signInSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: validated.email },
  });

  if (!user) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  const isValid = await bcrypt.compare(validated.password, user.passwordHash);
  if (!isValid) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );

  sendSuccess(res, {
    auth_token: token,
    user: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
    },
  });
}

