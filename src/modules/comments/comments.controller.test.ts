import request from 'supertest';
import { createApp } from '../../app';
import prisma from '../../db/prisma';

const app = createApp();

describe('Comments API', () => {
  let videoId: string;
  let authToken: string;

  beforeAll(async () => {
    // Create a test video
    const video = await prisma.video.create({
      data: {
        title: 'Test Video',
        durationSeconds: 120,
        videoUrl: '/test/video.mp4',
        description: 'Test description',
      },
    });
    videoId = video.id;

    // Create a test user and get auth token
    const bcrypt = require('bcrypt');
    const jwt = require('jsonwebtoken');
    const passwordHash = await bcrypt.hash('Test123!', 10);
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash,
        displayName: 'Test User',
      },
    });
    authToken = jwt.sign(
      { userId: user.id, email: user.email, displayName: user.displayName },
      process.env.JWT_SECRET || 'test-secret'
    );
  });

  afterAll(async () => {
    await prisma.comment.deleteMany();
    await prisma.video.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/comments', () => {
    it('should create an anonymous comment', async () => {
      const response = await request(app)
        .post('/api/comments')
        .send({
          videoId,
          text: 'Great video!',
          displayName: 'Anonymous User',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('Great video!');
      expect(response.body.data.displayName).toBe('Anonymous User');
    });

    it('should create an authenticated comment', async () => {
      const response = await request(app)
        .post('/api/comments')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          videoId,
          text: 'Authenticated comment',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.text).toBe('Authenticated comment');
    });

    it('should reject comment with text too long', async () => {
      const longText = 'a'.repeat(501);
      await request(app)
        .post('/api/comments')
        .send({
          videoId,
          text: longText,
        })
        .expect(400);
    });
  });

  describe('GET /api/comments', () => {
    it('should get comments for a video', async () => {
      const response = await request(app)
        .get(`/api/comments?videoId=${videoId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.items)).toBe(true);
    });
  });
});

