import request from 'supertest';
import { createApp } from '../../app';
import prisma from '../../db/prisma';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const app = createApp();

describe('Diary API', () => {
  let authToken: string;
  let userId: string;
  let diaryId: string;

  beforeAll(async () => {
    // Create test user
    const passwordHash = await bcrypt.hash('Test123!', 10);
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash,
        displayName: 'Test User',
      },
    });
    userId = user.id;
    authToken = jwt.sign(
      { userId: user.id, email: user.email, displayName: user.displayName },
      process.env.JWT_SECRET || 'test-secret'
    );

    // Create test diary
    const diary = await prisma.diary.create({
      data: {
        title: 'Test Diary',
        publisher: 'Test Publisher',
        date: new Date(),
        thumbnailUrl: '/test/thumb.jpg',
        excerpt: 'Test excerpt',
        contentUrl: '/test/content.html',
      },
    });
    diaryId = diary.id;
  });

  afterAll(async () => {
    await prisma.favorite.deleteMany();
    await prisma.diary.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('GET /api/diary', () => {
    it('should get paginated diaries', async () => {
      const response = await request(app)
        .get('/api/diary?page=1&pageSize=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toBeDefined();
      expect(response.body.data.page).toBe(1);
      expect(response.body.data.pageSize).toBe(10);
    });

    it('should support search query', async () => {
      const response = await request(app)
        .get('/api/diary?q=Test')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('PUT /api/diary/collection', () => {
    it('should add diary to collection', async () => {
      const response = await request(app)
        .put('/api/diary/collection')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          diaryId,
          action: 'add',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.count).toBeGreaterThan(0);
    });

    it('should remove diary from collection', async () => {
      await request(app)
        .put('/api/diary/collection')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          diaryId,
          action: 'remove',
        })
        .expect(200);
    });

    it('should require authentication', async () => {
      await request(app)
        .put('/api/diary/collection')
        .send({
          diaryId,
          action: 'add',
        })
        .expect(401);
    });
  });

  describe('GET /api/diary/collection', () => {
    it('should get user collection', async () => {
      // First add a diary
      await request(app)
        .put('/api/diary/collection')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          diaryId,
          action: 'add',
        });

      const response = await request(app)
        .get('/api/diary/collection')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.items)).toBe(true);
    });
  });
});

