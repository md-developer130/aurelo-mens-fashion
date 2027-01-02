# AURELO API — Google Cloud Run (or any Docker host: Oracle VM, VPS, …)
# Build context is this backend/ directory. Cloud Run injects PORT=8080;
# server.js reads it, so no port is hardcoded here.
FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

# Production deps only — mongodb-memory-server is a devDependency and is
# intentionally excluded (production must use MongoDB Atlas via MONGODB_URI).
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# server.js creates uploads/ at boot; pre-create it owned by the runtime user.
# NOTE: on Cloud Run this filesystem is ephemeral — use image URLs (or
# Cloudflare R2/S3) for product uploads, not local files. See DEPLOY.md.
RUN mkdir -p uploads && chown -R node:node /app
USER node

EXPOSE 8080
CMD ["node", "server.js"]
