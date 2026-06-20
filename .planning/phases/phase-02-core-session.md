# Nancy Bot — Phase 2: Nancy Core Session

## Goal
Start Nancy's own session, connect to WhatsApp via pairing code, persist auth state in `sessions/nancy_main/`, and implement auto-reconnection on crash/restart.

## User Inputs (Captured)
- Bot Number: `923124030056`
- Owner Number: `923124030056` (Same)

## Steps
- [x] Create `lib/noiseFilter.js` to suppress libsignal logging
- [x] Create `lib/logger.js` to define silent pino loggers
- [x] Create `index.js` to bootstrap Nancy's own connection
- [x] Implement pairing code readline flow with fallback to `config.BOT_NUMBER`
- [x] Implement connection.update handler with exponential backoff reconnect logic
- [x] Send startup message to owner on successful connection
- [x] Test the bot connection to ensure it works and saves session

## Output Files
- `lib/noiseFilter.js` (Done)
- `lib/logger.js` (Done)
- `index.js` (Done)

## Status: COMPLETE
