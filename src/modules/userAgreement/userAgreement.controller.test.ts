import request from 'supertest';
import { createApp } from '../../app';

const app = createApp();

describe('User Agreement API', () => {
  describe('GET /api/user-agreement', () => {
    it('should return user agreement content', async () => {
      const response = await request(app)
        .get('/api/user-agreement')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBeDefined();
    });
  });
});

