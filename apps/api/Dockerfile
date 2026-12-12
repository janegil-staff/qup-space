# apps/api/Dockerfile
# Production image for the API. Build from the repo root:
#   docker build -f apps/api/Dockerfile -t qup-space-api .
# Only the API and the shared package are installed; web and mobile are left out.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci -w @qup-space/api --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY packages/shared ./packages/shared
COPY apps/api/package.json ./apps/api/
COPY apps/api/src ./apps/api/src
USER node
EXPOSE 4000
CMD ["node", "apps/api/src/server.js"]
