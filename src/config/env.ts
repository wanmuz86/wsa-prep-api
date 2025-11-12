import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: parseInt(process.env.PORT || '8081', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || '',
  rateLimitWindowMinutes: parseInt(
    process.env.RATE_LIMIT_WINDOW_MINUTES || '15',
    10
  ),
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
};

if (env.nodeEnv === 'production' && (!env.jwtSecret || env.jwtSecret.length < 32)) {
  throw new Error(
    'JWT_SECRET must be set and at least 32 characters long in production'
  );
}

// Default for development
if (!env.jwtSecret) {
  env.jwtSecret = 'dev-secret-key-min-32-chars-for-development-only';
}

