# ─────────────────────────────────────────────────────────────────────────────
#  NANCY BOT — Dockerfile
#  Hugging Face Spaces requires port 7860 and a non-root user.
#  This image is based on Node.js LTS Alpine (lightweight & secure).
# ─────────────────────────────────────────────────────────────────────────────

# Use official Node.js LTS Alpine image
FROM node:lts-alpine

# Install system dependencies required by native modules
# py3-setuptools restores 'distutils' removed in Python 3.12+
# canvas needs cairo-dev, pango-dev, libjpeg-turbo-dev, giflib-dev
RUN apk add --no-cache \
    python3 \
    python3-dev \
    py3-setuptools \
    make \
    g++ \
    git \
    ffmpeg \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont \
    cairo-dev \
    pango-dev \
    libjpeg-turbo-dev \
    giflib-dev \
    pixman-dev \
    pangomm-dev

# Tell Puppeteer to skip downloading Chromium (we use system chromium)
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Set home and working directory
ENV HOME=/home/node
WORKDIR $HOME/app

# Give ownership to the built-in non-root 'node' user
RUN chown -R node:node $HOME/app

# Switch to non-root user for HF security compliance
USER node

# Copy package files first (layer cache optimization — only re-runs npm ci if these change)
COPY --chown=node:node package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy all source files (sessions included for pre-paired auth state)
COPY --chown=node:node . .

# Ensure runtime directories exist with correct ownership
RUN mkdir -p sessions databases data temp media

# Hugging Face strictly requires port 7860
EXPOSE 7860

# Start the bot
CMD ["node", "index.js"]
