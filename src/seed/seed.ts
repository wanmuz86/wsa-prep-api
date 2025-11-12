import prisma from '../db/prisma';
import bcrypt from 'bcrypt';
import fs from 'fs/promises';
import path from 'path';
import { DATA_DIR } from '../utils/filePaths';

interface GalleryItem {
  id: string;
  caption: string;
  uploader: string;
  image_url: string;
  views: number;
  popularity: number;
  timestamp: string;
}

interface VideoItem {
  id: string;
  title: string;
  duration: number | string; // Can be number (seconds) or string (MM:SS format)
  video_url: string;
  views: number;
  timestamp: string;
  description: string;
  thumbnail_url?: string; // Optional thumbnail URL
}

interface DiaryItem {
  id: string;
  title: string;
  publisher: string;
  date: string;
  thumbnailUrl: string;
  excerpt: string;
  contentUrl: string;
}

async function loadJsonFile<T>(filename: string): Promise<T> {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch (err) {
    console.warn(`Warning: Could not load ${filename}, using empty array`);
    return [] as unknown as T;
  }
}

async function seed(): Promise<void> {
  console.log('Starting seed...');

  // Clear existing data
  await prisma.viewEvent.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.video.deleteMany();
  await prisma.photo.deleteMany();
  await prisma.diary.deleteMany();
  await prisma.user.deleteMany();

  // Seed demo user
  const passwordHash = await bcrypt.hash('Demo2025!', 10);
  const demoUser = await prisma.user.create({
    data: {
      email: 'demo@asean2025.org',
      passwordHash,
      displayName: 'Demo User',
      avatarUrl: null,
    },
  });
  console.log('Created demo user:', demoUser.email);

  // Seed photos from gallery.json
  let galleryData = await loadJsonFile<GalleryItem[]>('gallery.json');
  if (galleryData.length > 0) {
    for (const item of galleryData) {
      await prisma.photo.create({
        data: {
          id: item.id,
          caption: item.caption,
          uploader: item.uploader,
          imageUrl: item.image_url,
          views: item.views || 0,
          popularity: item.popularity || 0.0,
          timestamp: new Date(item.timestamp),
        },
      });
    }
    console.log(`Seeded ${galleryData.length} photos`);
  } else {
    // Create mock photos
    const mockPhotos = Array.from({ length: 10 }, (_, i) => ({
      caption: `ASEAN Photo ${i + 1}`,
      uploader: `Photographer ${i + 1}`,
      imageUrl: `/public/images/photo${i + 1}.jpg`,
      views: Math.floor(Math.random() * 1000),
      popularity: Math.random() * 5,
      timestamp: new Date(Date.now() - i * 86400000),
    }));
    for (const photo of mockPhotos) {
      await prisma.photo.create({ data: photo });
    }
    console.log('Created 10 mock photos');
    // Get created mock photo IDs for favorites seeding
    const mockPhotosCreated = await prisma.photo.findMany({
      orderBy: { timestamp: 'desc' },
      take: 10,
    });
    galleryData = mockPhotosCreated.map(p => ({
      id: p.id,
      caption: p.caption,
      uploader: p.uploader,
      image_url: p.imageUrl,
      views: p.views,
      popularity: p.popularity,
      timestamp: p.timestamp.toISOString(),
    }));
  }

  // Helper function to convert duration to seconds
  function parseDuration(duration: number | string): number {
    if (typeof duration === 'number') {
      return duration;
    }
    // Parse "MM:SS" format
    const parts = duration.split(':');
    if (parts.length === 2) {
      const minutes = parseInt(parts[0], 10);
      const seconds = parseInt(parts[1], 10);
      return minutes * 60 + seconds;
    }
    // Fallback: try to parse as number
    return parseInt(duration, 10) || 0;
  }

  // Seed videos from videos.json
  let videosData = await loadJsonFile<VideoItem[]>('videos.json');
  if (videosData.length > 0) {
    for (const item of videosData) {
      await prisma.video.create({
        data: {
          id: item.id,
          title: item.title,
          durationSeconds: parseDuration(item.duration),
          videoUrl: item.video_url,
          thumbnailUrl: item.thumbnail_url || null,
          views: item.views || 0,
          description: item.description,
          timestamp: new Date(item.timestamp),
        },
      });
    }
    console.log(`Seeded ${videosData.length} videos`);
  } else {
    // Create mock videos
    const mockVideos = Array.from({ length: 5 }, (_, i) => ({
      title: `ASEAN Video ${i + 1}`,
      durationSeconds: 60 + i * 30,
      videoUrl: `/public/videos/video${i + 1}.mp4`,
      views: Math.floor(Math.random() * 500),
      description: `Description for ASEAN Video ${i + 1}`,
      timestamp: new Date(Date.now() - i * 86400000),
    }));
    for (const video of mockVideos) {
      await prisma.video.create({ data: video });
    }
    console.log('Created 5 mock videos');
    // Get created mock video IDs for favorites seeding
    const mockVideosCreated = await prisma.video.findMany({
      orderBy: { timestamp: 'desc' },
      take: 5,
    });
    videosData = mockVideosCreated.map(v => ({
      id: v.id,
      title: v.title,
      duration: v.durationSeconds,
      video_url: v.videoUrl,
      views: v.views,
      timestamp: v.timestamp.toISOString(),
      description: v.description,
    }));
  }

  // Seed diaries from diaries.json
  const diariesData = await loadJsonFile<DiaryItem[]>('diaries.json');
  if (diariesData.length > 0) {
    for (const item of diariesData) {
      await prisma.diary.create({
        data: {
          id: item.id,
          title: item.title,
          publisher: item.publisher,
          date: new Date(item.date),
          thumbnailUrl: item.thumbnailUrl,
          excerpt: item.excerpt,
          contentUrl: item.contentUrl,
        },
      });
    }
    console.log(`Seeded ${diariesData.length} diaries`);
  } else {
    // Create mock diaries
    const mockDiaries = Array.from({ length: 8 }, (_, i) => ({
      title: `ASEAN Diary Entry ${i + 1}`,
      publisher: `Publisher ${i + 1}`,
      date: new Date(Date.now() - i * 86400000),
      thumbnailUrl: `/public/images/diary${i + 1}.jpg`,
      excerpt: `Excerpt for diary entry ${i + 1}`,
      contentUrl: `/data/diary${i + 1}.html`,
    }));
    for (const diary of mockDiaries) {
      await prisma.diary.create({ data: diary });
    }
    console.log('Created 8 mock diaries');
  }

  // Seed favorites for demo user
  // Favorite some videos (first 3 videos)
  if (videosData.length >= 3) {
    for (let i = 0; i < 3; i++) {
      await prisma.favorite.create({
        data: {
          userId: demoUser.id,
          entityType: 'video',
          entityId: videosData[i].id,
        },
      });
    }
    console.log('Seeded 3 video favorites');
  }

  // Favorite some photos (first 5 photos)
  if (galleryData.length >= 5) {
    for (let i = 0; i < 5; i++) {
      await prisma.favorite.create({
        data: {
          userId: demoUser.id,
          entityType: 'photo',
          entityId: galleryData[i].id,
        },
      });
    }
    console.log('Seeded 5 photo favorites');
  }

  console.log('Seed completed!');
}

seed()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

