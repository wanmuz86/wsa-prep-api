#!/bin/sh
set -e

# Create database directory if it doesn't exist
# Extract directory from DATABASE_URL (e.g., "file:./dev.db" -> "./dev.db")
if [ -n "$DATABASE_URL" ]; then
  DB_PATH="${DATABASE_URL#file:}"
  # Remove leading ./ if present
  DB_PATH="${DB_PATH#./}"
  DB_DIR=$(dirname "$DB_PATH")
  
  # Create directory if it's not current directory
  if [ "$DB_DIR" != "." ] && [ -n "$DB_DIR" ]; then
    mkdir -p "$DB_DIR"
  fi
fi

# Run Prisma migrations or push schema
echo "Setting up database..."

# Check if migrations directory exists and has migrations
if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations 2>/dev/null)" ]; then
  echo "Migrations found, applying..."
  npx prisma migrate deploy
  echo "Migrations applied successfully"
else
  echo "No migrations found, pushing schema..."
  npx prisma db push --accept-data-loss
  echo "Schema pushed successfully"
fi

# Seed demo data (user, diaries, photos, videos)
echo "Seeding demo data..."
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
const prisma = new PrismaClient();

async function loadJsonFile(filename) {
  const filePath = path.join('data', filename);
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.warn(\`Warning: Could not load \${filename}, using empty array\`);
    return [];
  }
}

async function seedData() {
  try {
    // Seed demo user
    let user = await prisma.user.findUnique({
      where: { email: 'demo@asean2025.org' }
    });
    
    if (!user) {
      const passwordHash = await bcrypt.hash('Demo2025!', 10);
      user = await prisma.user.create({
        data: {
          email: 'demo@asean2025.org',
          passwordHash,
          displayName: 'Demo User',
          avatarUrl: null,
        },
      });
      console.log('Created demo user:', user.email);
    } else {
      console.log('Demo user already exists:', user.email);
    }

    // Seed diaries
    const diariesData = await loadJsonFile('diaries.json');
    if (diariesData.length > 0) {
      let diaryCount = 0;
      for (const item of diariesData) {
        try {
          await prisma.diary.upsert({
            where: { id: item.id },
            update: {
              title: item.title,
              publisher: item.publisher,
              date: new Date(item.date),
              thumbnailUrl: item.thumbnailUrl,
              excerpt: item.excerpt,
              contentUrl: item.contentUrl,
            },
            create: {
              id: item.id,
              title: item.title,
              publisher: item.publisher,
              date: new Date(item.date),
              thumbnailUrl: item.thumbnailUrl,
              excerpt: item.excerpt,
              contentUrl: item.contentUrl,
            },
          });
          diaryCount++;
        } catch (err) {
          // Skip if already exists
        }
      }
      console.log(\`Seeded \${diaryCount} diary entries\`);
    }

    // Seed photos from gallery.json
    const galleryData = await loadJsonFile('gallery.json');
    if (galleryData.length > 0) {
      let photoCount = 0;
      for (const item of galleryData) {
        try {
          await prisma.photo.upsert({
            where: { id: item.id },
            update: {
              caption: item.caption,
              uploader: item.uploader,
              imageUrl: item.image_url,
              views: item.views || 0,
              popularity: item.popularity || 0.0,
              timestamp: new Date(item.timestamp),
            },
            create: {
              id: item.id,
              caption: item.caption,
              uploader: item.uploader,
              imageUrl: item.image_url,
              views: item.views || 0,
              popularity: item.popularity || 0.0,
              timestamp: new Date(item.timestamp),
            },
          });
          photoCount++;
        } catch (err) {
          // Skip if already exists
        }
      }
      console.log(\`Seeded \${photoCount} photos\`);
    }

    // Seed videos from videos.json
    const videosData = await loadJsonFile('videos.json');
    if (videosData.length > 0) {
      let videoCount = 0;
      for (const item of videosData) {
        try {
          await prisma.video.upsert({
            where: { id: item.id },
            update: {
              title: item.title,
              durationSeconds: item.duration,
              videoUrl: item.video_url,
              views: item.views || 0,
              description: item.description,
              timestamp: new Date(item.timestamp),
            },
            create: {
              id: item.id,
              title: item.title,
              durationSeconds: item.duration,
              videoUrl: item.video_url,
              views: item.views || 0,
              description: item.description,
              timestamp: new Date(item.timestamp),
            },
          });
          videoCount++;
        } catch (err) {
          // Skip if already exists
        }
      }
      console.log(\`Seeded \${videoCount} videos\`);
    }

    console.log('Demo data seeding completed!');
    await prisma.\$disconnect();
  } catch (error) {
    console.error('Error seeding data:', error.message);
    await prisma.\$disconnect();
    process.exit(1);
  }
}

seedData();
"

# Start the application
echo "Starting server..."
exec "$@"

