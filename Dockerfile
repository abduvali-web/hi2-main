# Multi-stage Dockerfile for development and production
FROM node:18-alpine AS base

# Install dependencies only for production
RUN npm ci --only=production && npm cache clean --force

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY package-lock.json ./

# Copy source code
COPY src/ ./src/
COPY public/ ./public/
COPY prisma/ ./prisma/
COPY next.config.ts ./
COPY tsconfig.json ./
COPY tailwind.config.ts ./
COPY postcss.config.mjs ./

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Start the application
CMD ["npm", "start"]