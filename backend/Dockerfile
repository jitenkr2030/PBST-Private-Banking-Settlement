# PBST Backend - Dockerfile
# Multi-stage build for production optimization
# Author: MiniMax Agent
# Created: 2025-11-21

# Stage 1: Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Copy source code
COPY . .

# Stage 2: Production stage
FROM node:18-alpine

# Install system dependencies
RUN apk add --no-cache \
    tini \
    curl \
    ca-certificates \
    && rm -rf /var/cache/apk/*

# Create app directory
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S pbst && \
    adduser -u 1001 -S pbst -G pbst

# Copy from builder
COPY --from=builder --chown=pbst:pbst /app/node_modules ./node_modules
COPY --chown=pbst:pbst . .

# Create necessary directories
RUN mkdir -p logs uploads reports backups wallet && \
    chown -R pbst:pbst logs uploads reports backups wallet

# Switch to non-root user
USER pbst

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node healthcheck.js || exit 1

# Use tini for proper signal handling
ENTRYPOINT ["/sbin/tini", "--"]

# Start application
CMD ["node", "server.js"]
