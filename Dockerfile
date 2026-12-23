# Setara web app. Build arguments are public values that end up in the browser bundle.
# Runtime settings (SETARA_DATA_DRIVER, SUPABASE_SERVICE_ROLE_KEY) belong in the host's
# environment, never in this file or in a build argument.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
# The runner has no source to build the service worker from, so it must be prerendered by now.
RUN node -e "if (!require('./.next/prerender-manifest.json').routes['/serwist/sw.js']) throw new Error('/serwist/sw.js was not prerendered')"

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# `next start` writes its image and page cache under .next, so the app user owns the files.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
# Fails the build if file tracing missed sharp's native library.
RUN node -e "require('sharp')({ create: { width: 1, height: 1, channels: 3, background: '#fff' } }).webp().toBuffer().catch((e) => { console.error(e); process.exit(1) })"
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/manifest.webmanifest" || exit 1
CMD ["node", "server.js"]
