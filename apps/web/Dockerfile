# Web app image. Build from the repo root (see STACK.md):
#   podman build -f apps/web/Dockerfile -t fenix-web .
# The base image is pinned by digest; Dependabot keeps it current (HARDENING.md).

FROM docker.io/library/node:26-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS build
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo
COPY . .
# Node 26 ships without corepack: install the exact pnpm version from packageManager.
RUN npm install --global --ignore-scripts "pnpm@$(node -p "require('./package.json').packageManager.split('@')[1]")"
# Same supply chain rules as the repo: frozen lockfile and pnpm-workspace.yaml settings.
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @fenix/web build

FROM docker.io/library/node:26-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
# Code stays owned by root, read-only to the app; only the Next.js cache is writable.
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
RUN mkdir -p apps/web/.next/cache && chown node:node apps/web/.next/cache
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
