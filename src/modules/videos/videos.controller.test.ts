import request from 'supertest';
import { createApp } from '../../app';
import prisma from '../../db/prisma';

const app = createApp();

describe('Videos API', () => {
  let videoId: string;

  beforeAll(async () => {
    const video = await prisma.video.create({
      data: {
        title: 'Test Video',
        durationSeconds: 120,
        videoUrl: '/test/video.mp4',
        views: 0,
        description: 'Test description',
      },
    });
    videoId = video.id;
  });

  afterAll(async () => {
    await prisma.viewEvent.deleteMany();
    await prisma.video.deleteMany();
    await prisma.$disconnect();
  });

  describe('GET /api/videos', () => {
    it('should get paginated videos', async () => {
      const response = await request(app)
        .get('/api/videos?page=1&pageSize=10')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.items).toBeDefined();
    });
  });

  describe('POST /api/videos/:id/track-view', () => {
    it('should track view and increment count', async () => {
      const response = await request(app)
        .post(`/api/videos/${videoId}/track-view`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.views).toBeGreaterThan(0);
    });
  });
});

