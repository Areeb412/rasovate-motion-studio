# Motion Studio container (client VPS). Node 22 + Remotion's pinned Chrome Headless Shell + ffmpeg (beat join only) + local fonts.
# Remotion is CLIENT-INSTALLED: building this image on the client's VPS installs it from npm under the client's own Remotion licence.
FROM node:22.23.5-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    NODE_ENV=production \
    REMOTION_DISABLE_TELEMETRY=1

# Chrome Headless Shell runtime libs + ffmpeg + python venv support for rembg cut-outs
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl git ffmpeg python3 python3-venv \
      libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 \
      libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
COPY install ./install
COPY scripts ./scripts
COPY fonts ./fonts
COPY public ./public
RUN MS_PREFIX=/opt bash install/install_motion_studio.sh
COPY . .

# Internal network only: the engine and Hermes reach it on the compose network.
EXPOSE 7420
USER node
CMD ["bash", "-lc", "source .toolchain/env.sh && npx tsx src/api/server.ts"]
