# syntax=docker/dockerfile:1
# Amble — single container: Express API + built React frontend (SQLite volume).

# ---------------- build stage ----------------
FROM node:20-slim AS build
WORKDIR /app
ENV CI=true

# Install deps from manifests first (better layer caching)
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci

# Copy sources
COPY backend ./backend
COPY frontend ./frontend
COPY .env.example ./

# Generate the Prisma client and compile both packages
RUN npx prisma generate --schema backend/prisma/schema.prisma \
  && npm run build

# ---------------- runtime stage ----------------
FROM node:20-slim AS runtime
ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

# Keep dev deps so `prisma db push`/seed can run at boot (simplest reliable image)
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/backend ./backend
COPY --from=build /app/frontend/dist ./frontend/dist

WORKDIR /app/backend
EXPOSE 4000

# Optionally seed sample trips on first boot (SEED_ON_START=true)
CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"$SEED_ON_START\" = \"true\" ]; then npx tsx prisma/seed.ts; fi && node dist/index.js"]
