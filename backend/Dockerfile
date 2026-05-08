FROM node:20-alpine

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

# Drop privileges
USER appuser

EXPOSE 3001

CMD ["node", "server.js"]
