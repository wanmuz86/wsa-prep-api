# ASEAN Summit 2025 API Documentation

Complete API documentation for the ASEAN Summit 2025 Companion App.

**Base URL:** `http://localhost:8081`  
**API Version:** 1.0.0

## Table of Contents

1. [Authentication](#authentication)
2. [Diary](#diary)
3. [Gallery (Photos)](#gallery-photos)
4. [Videos](#videos)
5. [Comments](#comments)
6. [Favorites/Collection](#favoritescollection)
7. [About](#about)
8. [Economy](#economy)
9. [Welcome](#welcome)
10. [User Agreement](#user-agreement)
11. [Media Upload](#media-upload)
12. [Downloads](#downloads)
13. [File Serving](#file-serving)
14. [Common Features](#common-features)

---

## Authentication

### POST `/api/users/signin`

Sign in with email and password to get an authentication token.

**Request:**
```json
{
  "email": "demo@asean2025.org",
  "password": "Demo2025!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "auth_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "displayName": "Demo User",
      "email": "demo@asean2025.org",
      "avatarUrl": null
    }
  }
}
```

**Error Responses:**
- `400 Bad Request` - Invalid email or password format
- `401 Unauthorized` - Invalid credentials

**Example:**
```bash
curl -X POST http://localhost:8081/api/users/signin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@asean2025.org",
    "password": "Demo2025!"
  }'
```

---

## Diary

### GET `/api/diary`

Get paginated diary entries.

**Query Parameters:**
- `page` (integer, default: 1) - Page number
- `pageSize` (integer, default: 12) - Items per page
- `q` (string, optional) - Search query (searches title and publisher)
- `sort` (string, default: "date") - Sort field: `date` | `title` | `publisher`
- `order` (string, default: "desc") - Sort order: `asc` | `desc`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "770e8400-e29b-41d4-a716-446655440001",
        "title": "Day 1: Opening Ceremony",
        "publisher": "ASEAN Secretariat",
        "date": "2025-01-15T09:00:00Z",
        "thumbnailUrl": "http://localhost:8081/public/images/diary1.png",
        "excerpt": "The ASEAN Summit 2025 officially commenced...",
        "contentUrl": "http://localhost:8081/data/diary1.html"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 12,
      "total": 3,
      "totalPages": 1,
      "pages": {
        "first": 1,
        "prev": null,
        "current": 1,
        "next": null,
        "last": 1,
        "window": [1]
      }
    }
  }
}
```

**Example:**
```bash
curl "http://localhost:8081/api/diary?page=1&pageSize=12&q=ASEAN&sort=date&order=desc"
```

---

## Gallery (Photos)

### GET `/api/gallery`

Get paginated photos from the gallery.

**Authentication:** Optional (if authenticated, includes `isLiked` field)

**Query Parameters:**
- `page` (integer, default: 1) - Page number
- `pageSize` (integer, default: 12) - Items per page
- `sort` (string, default: "timestamp") - Sort field: `views` | `popularity` | `timestamp`
- `order` (string, default: "desc") - Sort order: `asc` | `desc`
- `uploader` (string, optional) - Filter by uploader name
- `q` (string, optional) - Search query (searches caption and uploader)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "1",
        "caption": "ASEAN Summit Opening Ceremony",
        "uploader": "Official ASEAN",
        "image_url": "http://localhost:8081/public/images/gallery_1.jpg",
        "views": 1250,
        "popularity": 89,
        "timestamp": "2025-01-15T10:00:00Z",
        "isLiked": true
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 12,
      "total": 18,
      "totalPages": 2
    }
  }
}
```

**Example:**
```bash
# Without authentication
curl "http://localhost:8081/api/gallery?page=1&pageSize=12&sort=views&order=desc"

# With authentication (includes isLiked)
curl "http://localhost:8081/api/gallery?page=1&pageSize=12" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### POST `/api/gallery/:id/track-view`

Track a photo view (increments view count). Deduplicates views from the same IP within 24 hours.

**Parameters:**
- `id` (path parameter) - Photo ID

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "views": 1251
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:8081/api/gallery/1/track-view
```

---

## Videos

### GET `/api/videos`

Get paginated videos.

**Authentication:** Optional (if authenticated, includes `isLiked` field)

**Query Parameters:**
- `page` (integer, default: 1) - Page number
- `pageSize` (integer, default: 12) - Items per page
- `sort` (string, default: "timestamp") - Sort field: `views` | `duration` | `timestamp`
- `order` (string, default: "desc") - Sort order: `asc` | `desc`
- `q` (string, optional) - Search query (searches title and description)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "1",
        "title": "ASEAN Summit 2025 Opening Ceremony",
        "duration": 930,
        "duration_formatted": "15:30",
        "video_url": "http://localhost:8081/public/videos/video_1.mp4",
        "thumbnail_url": "http://localhost:8081/public/images/video_thumb_1.jpg",
        "views": 12500,
        "timestamp": "2025-01-15T10:00:00Z",
        "description": "The grand opening ceremony of the ASEAN Summit 2025...",
        "isLiked": true
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 12,
      "total": 8,
      "totalPages": 1
    }
  }
}
```

**Example:**
```bash
# Without authentication
curl "http://localhost:8081/api/videos?page=1&pageSize=12&sort=views&order=desc"

# With authentication (includes isLiked)
curl "http://localhost:8081/api/videos?page=1&pageSize=12" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### POST `/api/videos/:id/track-view`

Track a video view (increments view count). Deduplicates views from the same IP within 24 hours.

**Parameters:**
- `id` (path parameter) - Video ID

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "views": 12501
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:8081/api/videos/1/track-view
```

---

## Comments

### GET `/api/comments`

Get comments for a video.

**Query Parameters:**
- `videoId` (string, required) - Video ID
- `page` (integer, default: 1) - Page number
- `pageSize` (integer, default: 20) - Items per page

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "uuid",
        "videoId": "1",
        "userId": "uuid",
        "displayName": "Demo User",
        "text": "Great video!",
        "createdAt": "2025-01-15T10:00:00Z",
        "user": {
          "id": "uuid",
          "displayName": "Demo User",
          "email": "demo@asean2025.org",
          "avatarUrl": null
        }
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

**Example:**
```bash
curl "http://localhost:8081/api/comments?videoId=1&page=1&pageSize=20"
```

### POST `/api/comments`

Create a comment on a video. Can be anonymous or authenticated.

**Authentication:** Optional

**Request:**
```json
{
  "videoId": "1",
  "text": "Great video!",
  "displayName": "Anonymous"  // Required only for anonymous comments
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "videoId": "1",
    "userId": "uuid",
    "displayName": "Demo User",
    "text": "Great video!",
    "createdAt": "2025-01-15T10:00:00Z"
  }
}
```

**Example:**
```bash
# Authenticated comment
curl -X POST http://localhost:8081/api/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "videoId": "1",
    "text": "Great video!"
  }'

# Anonymous comment
curl -X POST http://localhost:8081/api/comments \
  -H "Content-Type: application/json" \
  -d '{
    "videoId": "1",
    "text": "Great video!",
    "displayName": "Anonymous"
  }'
```

---

## Favorites/Collection

### PUT `/api/diary/collection`

Add or remove a video or photo from favorites.

**Authentication:** Required

**Request:**
```json
{
  "entityType": "video",  // or "photo"
  "entityId": "1",
  "action": "add"  // or "remove"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "count": 8  // Total number of favorites
  }
}
```

**Error Responses:**
- `400 Bad Request` - Invalid request body
- `401 Unauthorized` - Missing or invalid token
- `404 Not Found` - Video or photo not found

**Example:**
```bash
# Add video to favorites
curl -X PUT http://localhost:8081/api/diary/collection \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "entityType": "video",
    "entityId": "1",
    "action": "add"
  }'

# Remove photo from favorites
curl -X PUT http://localhost:8081/api/diary/collection \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "entityType": "photo",
    "entityId": "1",
    "action": "remove"
  }'
```

### GET `/api/diary/collection`

Get all user favorites (videos and photos).

**Authentication:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "type": "video",
        "id": "1",
        "title": "ASEAN Summit 2025 Opening Ceremony",
        "duration": 930,
        "duration_formatted": "15:30",
        "video_url": "http://localhost:8081/public/videos/video_1.mp4",
        "thumbnail_url": "http://localhost:8081/public/images/video_thumb_1.jpg",
        "views": 12500,
        "timestamp": "2025-01-15T10:00:00Z",
        "description": "The grand opening ceremony..."
      },
      {
        "type": "photo",
        "id": "1",
        "caption": "ASEAN Summit Opening Ceremony",
        "uploader": "Official ASEAN",
        "image_url": "http://localhost:8081/public/images/gallery_1.jpg",
        "views": 1250,
        "popularity": 89,
        "timestamp": "2025-01-15T10:00:00Z"
      }
    ]
  }
}
```

**Example:**
```bash
curl http://localhost:8081/api/diary/collection \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## About

### GET `/api/about`

Get about page content.

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "title": "Unity in Diversity",
      "image_url": "http://localhost:8081/public/images/about_1.jpg",
      "body": "ASEAN represents a remarkable tapestry of cultures..."
    },
    {
      "id": "2",
      "title": "Regional Cooperation",
      "image_url": "http://localhost:8081/public/images/about_2.jpg",
      "body": "ASEAN has established itself as a model..."
    },
    {
      "id": "3",
      "title": "Shared Prosperity",
      "image_url": "http://localhost:8081/public/images/about_3.jpg",
      "body": "ASEAN's economic growth story..."
    }
  ]
}
```

**Example:**
```bash
curl http://localhost:8081/api/about
```

---

## Economy

### GET `/api/economy`

Get economy data with computed top 3 GDP countries.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "title": "ASEAN Economic Overview",
    "lastUpdated": "2025-01-15T00:00:00Z",
    "countries": [
      {
        "country_code": "ID",
        "country_name": "Indonesia",
        "name": "Indonesia",
        "gdp": 1319.1,
        "growth": 5.1,
        "rank_gdp": 1
      }
    ],
    "totalGDP": 3669.2,
    "unit": "USD billions",
    "top3GDP": [
      {
        "name": "Indonesia",
        "gdp": 1319.1
      },
      {
        "name": "Thailand",
        "gdp": 505.0
      },
      {
        "name": "Singapore",
        "gdp": 466.8
      }
    ]
  }
}
```

**Example:**
```bash
curl http://localhost:8081/api/economy
```

---

## Welcome

### GET `/api/welcome`

Get welcome page data.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "title": "Welcome to ASEAN Summit 2025",
    "message": "Welcome message content..."
  }
}
```

**Example:**
```bash
curl http://localhost:8081/api/welcome
```

---

## User Agreement

### GET `/api/user-agreement`

Get user agreement markdown content.

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "content": "# User Agreement\n\nContent in markdown format..."
  }
}
```

**Example:**
```bash
curl http://localhost:8081/api/user-agreement
```

---

## Media Upload

### POST `/api/media/annotated`

Upload an annotated image.

**Authentication:** Optional

**Request:** `multipart/form-data`
- `file` (file, required) - PNG image file (max 10MB)

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "url": "http://localhost:8081/storage/media/annotated/1234567890-abc123.png"
  }
}
```

**Error Responses:**
- `400 Bad Request` - Invalid file type or size exceeded

**Example:**
```bash
curl -X POST http://localhost:8081/api/media/annotated \
  -F "file=@image.png"
```

### POST `/api/media/annotated-frame`

Upload an annotated frame image.

**Authentication:** Optional

**Request:** `multipart/form-data`
- `file` (file, required) - PNG image file (max 10MB)

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "url": "http://localhost:8081/storage/media/annotated_frames/1234567890-abc123.png"
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:8081/api/media/annotated-frame \
  -F "file=@frame.png"
```

---

## Downloads

### POST `/api/downloads/gallery`

Request a gallery photo download.

**Request:**
```json
{
  "photoId": "uuid"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "url": "http://localhost:8081/storage/downloads/ASEANGallery/gallery_1.jpg",
    "filename": "gallery_1.jpg"
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:8081/api/downloads/gallery \
  -H "Content-Type: application/json" \
  -d '{
    "photoId": "1"
  }'
```

### POST `/api/downloads/video`

Request a video download (max 100MB).

**Request:**
```json
{
  "videoId": "uuid"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "url": "http://localhost:8081/storage/downloads/ASEANVideos/video_1.mp4",
    "filename": "video_1.mp4"
  }
}
```

**Error Responses:**
- `400 Bad Request` - Video file too large (exceeds 100MB)

**Example:**
```bash
curl -X POST http://localhost:8081/api/downloads/video \
  -H "Content-Type: application/json" \
  -d '{
    "videoId": "1"
  }'
```

---

## File Serving

### GET `/api/:path*`

Safely serve files from `/data` and `/public` directories.

**Parameters:**
- `path` (path parameter) - File path relative to data or public directory

**Response (200 OK):**
- Returns the file content with appropriate Content-Type header

**Example:**
```bash
# Serve a file from public directory
curl http://localhost:8081/api/images/gallery_1.jpg

# Serve a file from data directory
curl http://localhost:8081/api/diary1.html
```

**Security:**
- Path traversal protection enabled
- Only files in whitelisted directories are accessible

---

## Common Features

### Authentication

Most endpoints are public. Protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <auth_token>
```

To get an auth token, call `POST /api/users/signin` with valid credentials.

### Caching

GET endpoints support ETag caching:
- Include `If-None-Match` header with previous ETag value
- Server responds with `304 Not Modified` if content unchanged
- Cache-Control: `public, max-age=300` (5 minutes)

**Example:**
```bash
# First request
curl -I http://localhost:8081/api/videos
# Response includes: ETag: "abc123"

# Subsequent request with ETag
curl -H "If-None-Match: abc123" http://localhost:8081/api/videos
# Response: 304 Not Modified (if unchanged)
```

### Rate Limiting

- **Limit**: 100 requests per 15 minutes per IP
- Configured via `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MINUTES` environment variables
- Applies to all `/api/*` endpoints

### Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

**Common Error Codes:**
- `UNAUTHORIZED` - Authentication required or invalid token
- `NOT_FOUND` - Resource not found
- `BAD_REQUEST` - Invalid request data
- `FORBIDDEN` - Access denied
- `VALIDATION_ERROR` - Request validation failed

### Response Format

All successful responses follow this format:

```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

### Pagination

Paginated endpoints return data in this format:

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "pageSize": 12,
      "total": 100,
      "totalPages": 9,
      "pages": {
        "first": 1,
        "prev": null,
        "current": 1,
        "next": 2,
        "last": 9,
        "window": [1, 2, 3, 4, 5]
      }
    }
  }
}
```

### Full URLs

All media URLs (images, videos) are returned as full URLs including the host:

```
http://localhost:8081/public/images/gallery_1.jpg
http://localhost:8081/public/videos/video_1.mp4
```

### CORS

- CORS is enabled for all origins
- Credentials are supported
- Static files (videos, images) include CORS headers for cross-origin access

---

## Interactive API Documentation

Swagger/OpenAPI interactive documentation is available at:

**URL:** `http://localhost:8081/docs`

This provides an interactive interface to test all API endpoints directly from your browser.

---

## Base URL Configuration

The API runs on `http://localhost:8081` by default. To change this:

1. Set the `PORT` environment variable
2. Update the server URL in your client application

---

## Support

For issues or questions, please refer to the main README.md file or check the Swagger documentation at `/docs`.

