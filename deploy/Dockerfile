# syntax=docker/dockerfile:1.7

# Production image for Credibility at Scale.
#
# Targets:
#   runner   - the Next.js standalone server (default runtime image)
#   migrator - one-shot Drizzle migration runner, used by `docker compose run`
#   backup   - nightly SQLite + media snapshot image, used by the systemd timer
#
# Build from the repository root:
#   docker build -f deploy/Dockerfile --target runner -t credibility-at-scale-app:local .

ARG NODE_VERSION=22
FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false
WORKDIR /app

# One runtime identity for every stage that touches the storage volume. The
# named volume is initialised from this image on first mount, so the directories
# and their ownership must exist here, not only in the runner stage.
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --create-home nextjs \
 && mkdir -p /storage/db /storage/media \
 && chown -R nextjs:nodejs /storage

# ---------------------------------------------------------------------------
# Dependencies (including dev dependencies, needed by the builder and migrator)
# ---------------------------------------------------------------------------
FROM base AS deps
# Native modules fall back to a source build when a prebuilt binary is not
# available for the target platform. These tools never reach the runner image.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------------------------------------------------------------------------
# Next.js production build (standalone output)
# ---------------------------------------------------------------------------
FROM deps AS builder
# Build-time values only. `lib/config/env.ts` validates the environment when a
# module is imported, and force-static routes (security.txt) bake `SITE_URL` at
# build time. These values make the build deterministic and production-shaped;
# the runner stage inherits none of them, so real runtime values come from the
# compose env file. The session value is an obvious dummy, never a credential.
ENV NODE_ENV=production \
    NEXT_OUTPUT=standalone \
    SITE_ENV=production \
    SITE_URL=https://credibilityatscale.com \
    SITE_INDEXABLE=false \
    SESSION_SECRET=build-time-dummy-not-used-at-runtime-000000000000
COPY . .
RUN npm run build

# ---------------------------------------------------------------------------
# Migration runner (one shot; no public port)
# ---------------------------------------------------------------------------
FROM deps AS migrator
ENV NODE_ENV=production \
    HOME=/home/nextjs
COPY tsconfig.json ./
COPY scripts/db-migrate.ts ./scripts/db-migrate.ts
COPY scripts/db-seed.ts ./scripts/db-seed.ts
COPY scripts/admin-create.ts ./scripts/admin-create.ts
COPY lib/db/migrations ./lib/db/migrations
COPY lib/db/schema.ts ./lib/db/schema.ts
COPY lib/auth ./lib/auth
COPY lib/content/public.ts ./lib/content/public.ts
USER nextjs
CMD ["./node_modules/.bin/tsx", "scripts/db-migrate.ts"]

# ---------------------------------------------------------------------------
# Runtime
# ---------------------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# The standalone server needs its static assets and public directory copied
# alongside server.js; Next does not include them automatically.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Keep image optimisation available even when tracing misses the optional
# sharp binaries. These are the Linux packages installed in the deps stage.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/sharp ./node_modules/sharp
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@img ./node_modules/@img

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]

# ---------------------------------------------------------------------------
# Backup image (alpine; contains sqlite3, age, rclone, tar)
# ---------------------------------------------------------------------------
FROM alpine:3.20 AS backup
RUN apk add --no-cache ca-certificates sqlite age rclone tar gzip tzdata
COPY deploy/backup.sh /usr/local/bin/backup.sh
RUN chmod 0755 /usr/local/bin/backup.sh
ENTRYPOINT ["/usr/local/bin/backup.sh"]
