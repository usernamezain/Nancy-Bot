// ─────────────────────────────────────────────────────────
//  Nancy Bot — Static Configuration
//  These values are loaded from .env at startup.
//  Do NOT hardcode secrets here — use .env instead.
//  Runtime toggles (open_mode etc.) are in settings.json
// ─────────────────────────────────────────────────────────

require('dotenv').config();

module.exports = {
    // ── Bot Identity ─────────────────────────────────────
    BOT_NAME: process.env.BOT_NAME || 'Nancy',
    BOT_NUMBER: process.env.BOT_NUMBER || '923121492602',
    OWNER_NUMBER: process.env.OWNER_NUMBER || '923121492602',

    // ── Bot Behavior ─────────────────────────────────────
    PREFIX: process.env.BOT_PREFIX || '.',
    POWERED_BY: process.env.POWERED_BY || 'Mughal Dev',
    THUMBNAIL_URL: process.env.THUMBNAIL_URL || '',

    // ── Welcome Message ───────────────────────────────────
    // Shown to unknown users who message Nancy
    // If empty, falls back to dynamic welcome message based on open_mode
    WELCOME_MESSAGE: process.env.WELCOME_MESSAGE || 'Nancy Working Tyype .help to Conitnue.. Devil Sire',

    // ── API Keys ─────────────────────────────────────────
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || '',
    GIFTED_API_KEY: process.env.GIFTED_API_KEY || 'gifted',
    GIFTED_API_BASE: process.env.GIFTED_API_BASE || 'https://api.gifted.co.ke',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GROQ_API_KEY: process.env.GROQ_API_KEY || '',
    SMVD_KEY: process.env.SMVD_KEY || '',

    // ── Session Config ───────────────────────────────────
    NANCY_SESSION_DIR: 'sessions/nancy_main',
    USER_SESSIONS_DIR: 'sessions',
    USER_DATABASES_DIR: 'databases',
    MASTER_DB_PATH: 'databases/master.db',

    // ── Expiry Defaults ──────────────────────────────────
    DEFAULT_EXPIRY_DAYS: 30,

    // ── Reconnect Config (exponential backoff) ───────────
    RECONNECT_BASE_MS: 2000,
    RECONNECT_MAX_MS: 60000,
    RECONNECT_MAX_TRIES: 10,
};
