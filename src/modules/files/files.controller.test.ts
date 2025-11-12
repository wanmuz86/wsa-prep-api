import request from 'supertest';
import { createApp } from '../../app';
import path from 'path';
import fs from 'fs/promises';
import { DATA_DIR } from '../../utils/filePaths';

const app = createApp();

describe('Files API', () => {
  beforeAll(async () => {
    // Create a test file
    const testFile = path.join(DATA_DIR, 'test.json');
    await fs.writeFile(testFile, JSON.stringify({ test: 'data' }));
  });

  afterAll(async () => {
    const testFile = path.join(DATA_DIR, 'test.json');
    try {
      await fs.unlink(testFile);
    } catch {
      // Ignore
    }
  });

  describe('GET /api/:path*', () => {
    it('should serve files from data directory', async () => {
      const response = await request(app)
        .get('/api/test.json')
        .expect(200);

      expect(response.body).toBeDefined();
    });

    it('should reject path traversal attempts', async () => {
      await request(app)
        .get('/api/../../etc/passwd')
        .expect(403);
    });
  });
});

