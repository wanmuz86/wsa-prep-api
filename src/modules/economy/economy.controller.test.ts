import request from 'supertest';
import { createApp } from '../../app';

const app = createApp();

describe('Economy API', () => {
  describe('GET /api/economy', () => {
    it('should return economy data with top3GDP', async () => {
      const response = await request(app)
        .get('/api/economy')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.top3GDP).toBeDefined();
      expect(Array.isArray(response.body.data.top3GDP)).toBe(true);
      expect(response.body.data.top3GDP.length).toBe(3);
    });
  });
});

