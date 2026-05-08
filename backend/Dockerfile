FROM node:20-alpine

# Install curl for healthcheck
RUN apk add --no-cache curl

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Cache deps layer
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy app source (filtered by .dockerignore)
COPY --chown=appuser:appgroup . .

USER appuser

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fs http://localhost:3001/api/health || exit 1

CMD ["node", "server.js"]
