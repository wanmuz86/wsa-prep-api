# ASEAN Summit 2025 Companion App API

Production-ready Node.js 20 + TypeScript API for the ASEAN Summit 2025 Companion App.

## 📚 Documentation

- **[Complete API Documentation](./API_DOCUMENTATION.md)** - Comprehensive API reference with examples
- **[Interactive Swagger Docs](http://localhost:8081/docs)** - Interactive API testing interface (when server is running)

## Tech Stack

- **Runtime**: Node.js 20
- **Framework**: Express 5
- **Language**: TypeScript
- **ORM**: Prisma with SQLite (dev) / PostgreSQL (production)
- **Authentication**: JWT (HS256) with bcrypt
- **Validation**: Zod
- **Security**: Helmet, CORS, Rate Limiting
- **Logging**: Pino (pretty in dev)
- **Documentation**: Swagger/OpenAPI 3
- **Testing**: Jest + Supertest

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env and set JWT_SECRET (minimum 32 characters)
# Example: JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed the database
npm run seed

# Start development server
npm run dev
```

The API will be available at `http://localhost:8081`

API documentation (Swagger) is available at `http://localhost:8081/docs`

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
PORT=8081
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
RATE_LIMIT_WINDOW_MINUTES=15
RATE_LIMIT_MAX=100
DATABASE_URL="file:./dev.db"
```

## Project Structure

```
.
├── src/
│   ├── app.ts                 # Express app setup
│   ├── server.ts              # Server entry point
│   ├── config/               # Configuration
│   ├── db/                   # Database (Prisma)
│   ├── middleware/           # Express middleware
│   ├── modules/              # Feature modules
│   │   ├── auth/
│   │   ├── diary/
│   │   ├── gallery/
│   │   ├── videos/
│   │   ├── comments/
│   │   ├── files/
│   │   └── ...
│   ├── utils/                # Utility functions
│   ├── docs/                 # Swagger setup
│   └── seed/                 # Database seeding
├── prisma/
│   └── schema.prisma         # Database schema
├── data/                     # Seed data (JSON files)
├── public/                   # Static assets
├── storage/                  # Generated files
└── dist/                     # Compiled output
```

## API Endpoints

### Authentication

#### POST `/api/users/signin`
Sign in with email and password.

**Request:**
```json
{
  "email": "demo@asean2025.org",
  "password": "Demo2025!"
}
```

**Response:**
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

### Diary

#### GET `/api/diary`
Get paginated diary entries.

**Query Parameters:**
- `page` (default: 1)
- `pageSize` (default: 12)
- `q` - Search query (title/publisher)
- `sort` - `date` | `title` | `publisher`
- `order` - `asc` | `desc`

**Example:**
```bash
curl "http://localhost:8081/api/diary?page=1&pageSize=12&q=ASEAN&sort=date&order=desc"
```

#### PUT `/api/diary/collection` (Auth required)
Add or remove diary from favorites.

**Request:**
```json
{
  "diaryId": "uuid",
  "action": "add" | "remove"
}
```

#### GET `/api/diary/collection` (Auth required)
Get user's favorite diaries.

### Gallery (Photos)

#### GET `/api/gallery`
Get paginated photos.

**Query Parameters:**
- `page`, `pageSize`
- `sort` - `views` | `popularity` | `timestamp`
- `order` - `asc` | `desc`
- `uploader` - Filter by uploader
- `q` - Search query

**Example:**
```bash
curl "http://localhost:8081/api/gallery?page=1&pageSize=12&sort=views&order=desc"
```

#### POST `/api/gallery/:id/track-view`
Track a photo view (increments view count).

### Videos

#### GET `/api/videos`
Get paginated videos.

**Query Parameters:**
- `page`, `pageSize`
- `sort` - `views` | `timestamp` | `duration`
- `order` - `asc` | `desc`
- `q` - Search query

#### POST `/api/videos/:id/track-view`
Track a video view.

### Comments

#### GET `/api/comments`
Get comments for a video.

**Query Parameters:**
- `videoId` (required)
- `page`, `pageSize`

#### POST `/api/comments`
Create a comment (anonymous or authenticated).

**Request:**
```json
{
  "videoId": "uuid",
  "text": "Great video!",
  "displayName": "Anonymous" // Optional for anonymous comments
}
```

### Other Endpoints

#### GET `/api/about`
Get about page content.

#### GET `/api/economy`
Get economy data with computed `top3GDP`.

#### GET `/api/welcome`
Get welcome page data.

#### GET `/api/user-agreement`
Get user agreement markdown.

#### GET `/api/:path*`
Safely serve files from `/data` and `/public` directories.

### Media Export (Optional)

#### POST `/api/media/annotated`
Upload annotated image (multipart/form-data, PNG only, max 10MB).

#### POST `/api/media/annotated-frame`
Upload annotated frame image.

#### POST `/api/downloads/gallery`
Request gallery photo download.

#### POST `/api/downloads/video`
Request video download (max 100MB).

## Authentication

Most endpoints are public. Protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <auth_token>
```

## Caching

GET endpoints support ETag caching:
- Include `If-None-Match` header with previous ETag value
- Server responds with `304 Not Modified` if content unchanged
- Cache-Control: `public, max-age=300` (5 minutes)

## Rate Limiting

- **Limit**: 100 requests per 15 minutes per IP
- Configured via `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MINUTES` env vars

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage
```

Test coverage includes:
- Auth (sign in, validation)
- Diary (pagination, search, collection)
- Gallery (pagination, view tracking)
- Videos (pagination, view tracking)
- Comments (create, list)
- User Agreement
- Economy (with top3GDP computation)
- File serving (path traversal protection)

## Database

### Prisma Commands

```bash
# Generate Prisma client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

### Seeding

The seed script loads data from `/data/*.json` files:
- `gallery.json` → Photos
- `videos.json` → Videos
- `diaries.json` → Diaries
- `economy.json` → Economy data (passthrough)
- `about.json` → About content (passthrough)

It also creates a demo user:
- Email: `demo@asean2025.org`
- Password: `Demo2025!`

## Docker

### Build

```bash
docker build -t asean-summit-api .
```

### Run

```bash
docker run -p 8081:8081 \
  -e JWT_SECRET=your-secret-here \
  -e DATABASE_URL="file:./prod.db" \
  asean-summit-api
```

## Storage Directories

- `/storage/media/annotated/` - Annotated images
- `/storage/media/annotated_frames/` - Annotated frame images
- `/storage/downloads/ASEANGallery/` - Gallery photo downloads
- `/storage/downloads/ASEANVideos/` - Video downloads

## Development

```bash
# Development server (with hot reload)
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint

# Format code
npm run format
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a strong `JWT_SECRET` (32+ characters)
3. Switch to PostgreSQL: update `DATABASE_URL` in `.env`
4. Run migrations: `npm run prisma:migrate`
5. Seed data: `npm run seed`
6. Build: `npm run build`
7. Start: `npm start`

## API Documentation

Interactive Swagger documentation is available at `/docs` when the server is running.

## License

ISC

## Support

For questions or issues, contact: info@asean2025.org

