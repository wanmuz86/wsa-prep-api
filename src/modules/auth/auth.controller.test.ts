import request from 'supertest';
import { createApp } from '../../app';
import prisma from '../../db/prisma';
import bcrypt from 'bcrypt';

const app = createApp();

describe('Auth API', () => {
  beforeAll(async () => {
    // Create test user
    const passwordHash = await bcrypt.hash('Test123!', 10);
    await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash,
        displayName: 'Test User',
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/users/signin', () => {
    it('should sign in with valid credentials', async () => {
      const response = await request(app)
        .post('/api/users/signin')
        .send({
          email: 'test@example.com',
          password: 'Test123!',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.auth_token).toBeDefined();
      expect(response.body.data.user.email).toBe('test@example.com');
    });

    it('should reject invalid password', async () => {
      const response = await request(app)
        .post('/api/users/signin')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('should reject invalid email', async () => {
      const response = await request(app)
        .post('/api/users/signin')
        .send({
          email: 'nonexistent@example.com',
          password: 'Test123!',
        })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should validate email format', async () => {
      const response = await request(app)
        .post('/api/users/signin')
        .send({
          email: 'invalid-email',
          password: 'Test123!',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate password requirements', async () => {
      const response = await request(app)
        .post('/api/users/signin')
        .send({
          email: 'test@example.com',
          password: 'short',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});

