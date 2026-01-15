# =============================================================================
# Web Crawler Fetcher Service - Production Dockerfile
# 
# Multi-stage build for optimized production image
# Author: Sai Santhosh V C
# License: MIT
# =============================================================================

# Stage 1: Build
FROM mcr.microsoft.com/playwright:v1.40.0-focal AS builder

WORKDIR /app

# Copy package files first for better layer caching
COPY package*.json ./
COPY tsconfig.json ./

# Install all dependencies (including dev)
RUN npm ci

# Copy source code
COPY src/ ./src/

# Build TypeScript
RUN npm run build

# Stage 2: Production
FROM mcr.microsoft.com/playwright:v1.40.0-focal AS production

# Set environment
ENV NODE_ENV=production

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Copy built files from builder stage
COPY --from=builder /app/dist ./dist

# Create non-root user for security
RUN groupadd -r webcrawler && \
    useradd -r -g webcrawler webcrawler && \
    chown -R webcrawler:webcrawler /app

USER webcrawler

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))" || exit 1

# Start the application
CMD ["node", "dist/index.js"]
