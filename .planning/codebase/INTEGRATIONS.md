# External Integrations

**Analysis Date:** 2026-07-16

## APIs & External Services

**WhatsApp Gateway:**
- WhatsApp Web Socket Service
  - SDK/Client: `@whiskeysockets/baileys`
  - Auth: Handled locally using custom multi-file authentication state stored on disk under `sessions/`

**AI & Natural Language:**
- OpenRouter API
  - SDK/Client: Direct HTTP via `axios`
  - Auth: `OPENROUTER_API_KEY`
- Gifted API (Utility/Media)
  - SDK/Client: Direct HTTP via `axios`
  - Auth: `GIFTED_API_KEY`
- SMVD API
  - SDK/Client: Direct HTTP via `axios`
  - Auth: `SMVD_KEY`

**Media Downloaders:**
- TikTok API Downloader: `@tobyg74/tiktok-api-dl`
- Facebook Downloader: `@renpwn/fb-downloader`
- Instagram Downloader: `instagram-url-direct`
- YT Downloader: `@distube/ytdl-core`
- Btch Downloader: `btch-downloader`

## Data Storage

**Databases:**
- SQLite (Local Database)
  - Connections: Local file path configurations.
  - Client: `sequelize` ORM wrapping the native `sqlite3` driver.
  - Master Database: `databases/master.db` - Stores registered users, master message log, auto-replies, business catalog, and portfolio links.
  - Per-User Databases: `databases/users/{phone}.db` - Dynamic database for each active sub-session storing isolated user settings, notes, auto-replies, and portfolio links.

**File Storage:**
- Local Filesystem only.
  - Baileys credentials and keys are stored in:
    - `sessions/nancy_main` for the primary WhatsApp session.
    - `sessions/{phone}` for each approved user session.
  - Media downloads or buffers are handled in-memory or using system temp directories.

**Caching:**
- Memory Caches:
  - `NodeCache` instances in `index.js` and `core/SessionManager.js` are used for:
    - message de-duplication (`processedMsgCache` with 600s TTL).
    - message retries (`msgRetryCounterCache`).
    - master handler greetings (`greetedUsers` with 1800s TTL).

## Authentication & Identity

**Auth Provider:**
- Custom Multi-device WhatsApp Auth
  - Implementation: Baileys `useMultiFileAuthState`. Credentials, session keys, and prekeys are written to the filesystem. When the session is logged out or expired, the folders are wiped.

## Monitoring & Observability

**Error Tracking:**
- None. Unhandled rejections and exceptions are trapped globally in `index.js` and parsed to filter transient web socket connection disconnects.

**Logs:**
- Pino Logger configured to `warn` level inside Baileys to suppress noise.
- Custom `lib/noiseFilter.js` monkey-patches `process.stdout.write` and `process.stderr.write` to discard heavy `libsignal` cryptographic/session handshake logs.
- Incoming command triggers are printed directly to stdout via `console.log`.

## CI/CD & Deployment

**Hosting:**
- Hostinger VPS (managed via PM2 and configured in `ecosystem.config.js`)
- Hugging Face Spaces (includes a lightweight HTTP server listening on port `7860` in `index.js` to satisfy container active state requirements).

**CI Pipeline:**
- None detected.

## Environment Configuration

**Required env vars:**
- `BOT_NAME` - Text name of the bot.
- `BOT_NUMBER` - Primary WhatsApp number.
- `OWNER_NUMBER` - Owner's primary WhatsApp number.
- `BOT_PREFIX` - Prefix symbol for command execution.
- `WELCOME_MESSAGE` - Welcome message sent to new users.
- `OPENROUTER_API_KEY` - API key for OpenRouter AI services.
- `GIFTED_API_KEY` - API key for Gifted Tech APIs.
- `SMVD_KEY` - API key for SMVD services.

---

*Integration audit: 2026-07-16*
