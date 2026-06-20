// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Logger
//  Configures silent pino loggers to keep console clean and readable.
// ─────────────────────────────────────────────────────────────────────────────

const pino = require("pino");

const logger = pino({ level: "silent" });
const filteredLogger = pino({ level: "silent" });

// Mock child logging method to prevent noise and crashes from nested Baileys calls
filteredLogger.child = () => filteredLogger;

module.exports = {
  logger,
  filteredLogger
};
