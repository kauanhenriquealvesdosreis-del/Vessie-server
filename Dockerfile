# Vessie-Nucleo server (GitHub-managed build/publish; no local Docker required)
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV VESSIE_HOST=0.0.0.0
ENV VESSIE_PORT=4317
ENV VESSIE_DATA_DIR=/data
ENV VESSIE_CACHE_DIR=/data/cache
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev --no-audit --no-fund; else npm install --omit=dev --no-audit --no-fund; fi

COPY --from=build /app/dist ./dist
COPY .env.example ./.env.example

VOLUME ["/data"]
EXPOSE 4317
CMD ["node", "dist/index.js"]
