# ===== Build stage =====
FROM node:20-slim AS builder
WORKDIR /app

# Install OpenSSL for Prisma (OpenSSL 3.x on Debian)
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
COPY prisma ./prisma/
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy source then generate and build
COPY . .
RUN npx prisma generate
RUN npm run build

# ===== Production stage =====
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production

# Install OpenSSL for Prisma (OpenSSL 3.x on Debian)
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
# Install Prisma CLI for migrations (needed in production)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev && npm install prisma --no-save; else npm install --omit=dev && npm install prisma --no-save; fi

# App artifacts
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src ./src
COPY --from=builder /app/prisma ./prisma

# ✅ Copy the generated Prisma client & engines AFTER installing deps
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Static & data
COPY data ./data
COPY public ./public

RUN mkdir -p storage/media/annotated \
    storage/media/annotated_frames \
    storage/downloads/ASEANGallery \
    storage/downloads/ASEANVideos \
    public/images

# Copy and set up entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8081

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8081/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/server.js"]