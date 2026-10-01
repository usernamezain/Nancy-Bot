# Technology Stack

**Analysis Date:** 2026-07-16

## Languages

**Primary:**
- JavaScript (ES6+ / CommonJS modules) - Used across all source files, handlers, database configurations, utilities, and plugins.

**Secondary:**
- None detected.

## Runtime

**Environment:**
- Node.js (v18+ recommended, supporting `--watch-path` flag in development)

**Package Manager:**
- npm (Node Package Manager)
- Lockfile: present (`package-lock.json`)

## Frameworks

**Core:**
- `@whiskeysockets/baileys` v6.7.18 - Provides the WhatsApp multi-device API socket layer.

**Testing:**
- Not detected (No unit testing frameworks configured in dependencies).

**Build/Dev:**
- Native Node.js watcher (`node --watch-path=...`) used for hot reloading during development.

## Key Dependencies

**Critical:**
- `sequelize` v6.37.7 - Object-Relational Mapper (ORM) used to manage databases.
- `sqlite3` v5.1.7 - Database engine for SQLite, backing the user registries and private databases.
- `dotenv` v17.4.2 - Manages environment variables loaded from `.env`.
- `pino` v8.15.0 - Lightweight logger used in Baileys sockets (configured to level "warn").
- `fs-extra` v11.3.3 - Promise-based file system utilities.

**Infrastructure:**
- `puppeteer-core` v25.1.0 - Headless Chrome automation tool used for resolving Cloudflare / CDN challenges.
- `sharp` v0.35.3 & `jimp` v1.6.1 - Image processing libraries.
- `wa-sticker-formatter` v4.4.4 - WebP sticker generation.
- `axios` v1.6.0 - HTTP client configured with TCP keep-alive settings.

## Configuration

**Environment:**
- Configured via `.env` file at root.
- Key configurations required:
  - `BOT_NAME`
  - `BOT_NUMBER` (Nancy primary pairing number)
  - `OWNER_NUMBER` (Owner's WhatsApp number)
  - `BOT_PREFIX` (Default: `.`)
  - `OPENROUTER_API_KEY`, `GIFTED_API_KEY`, `SMVD_KEY` (APIs/keys for downloader/fun/ai features)

**Build:**
- No build step required (runs directly using Node.js).
- `ecosystem.config.js` is present for PM2 production deployment.

## Platform Requirements

**Development:**
- Local Node.js environment on Windows/macOS/Linux.
- Local Chrome application binary is searched in standard directories by `lib/utils.js` for bypass navigation.

**Production:**
- Hostinger VPS or Hugging Face Spaces (includes http server port `7860` health-check keeping container active).

---

*Stack analysis: 2026-07-16*
