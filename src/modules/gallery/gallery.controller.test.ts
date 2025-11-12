import request from 'supertest';
import { createApp } from '../../app';
import prisma from '../../db/prisma';

const app = createApp();

describe('Gallery API', () => {
  let photoId: string;

  beforeAll(async () => {
    const photo = await prisma.photo.create({
      data: {
        caption: 'Test Photo',
        uploader: 'Test Uploader',
        imageUrl: '/test/photo.jpg',
        views: 0,
        popularity: 4.5,
      },
    });
    photoId = photo.id;
  });

  afterAll(async () => {
    await prisma.viewEvent.deleteMany();
    await prisma.photo.deleteMany();
    await prisma.$disconnect();
  });

  describe('GET /api/gallery', () => {
    it('should get paginated photos', async () => {
      const response = await request(app)
        .get('/api/gallery?page=1&pageSize=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toBeDefined();
    });

    it('should support sorting', async () => {
      const response = await request(app)
        .get('/api/gallery?sort=views&order=desc')
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/gallery/:id/track-view', () => {
    it('should track view and increment count', async () => {
      const response = await request(app)
        .post(`/api/gallery/${photoId}/track-view`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.views).toBeGreaterThan(0);
    });
  });
});

