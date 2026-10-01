# Codebase Concerns

**Analysis Date:** 2026-07-16

## Tech Debt

**Lack of Database Migrations:**
- Issue: Schema definition uses `sequelize.sync()` for initialization. Columns are patched manually using raw SQL check queries (e.g., `ALTER TABLE Users ADD COLUMN pairedPhone TEXT;`). This is fragile and error-prone as the database grows.
- Files: `lib/db/master.js`, `lib/db/userDb.js`
- Impact: Difficulty in deploying schema upgrades and rolling back database structure changes.
- Fix approach: Integrate a formal migration manager (e.g., Umzug or Sequelize-CLI migrations).

**Interactive Pairing Prompt Blocking Containerization:**
- Issue: If no session credentials exist, `index.js` opens a `readline` prompt asking for the pairing phone number.
- Files: `index.js`
- Impact: Blocks startup indefinitely when deploying in headless, non-interactive Docker environments or VPS startup services.
- Fix approach: Allow passing the pairing number as an environment variable or flag, falling back to a non-interactive wait or automatic shutdown if no input stream is available.

## Known Bugs

- None currently active. Previous recursive directory wipe loop and session loop reconnect anomalies have been resolved.

## Security Considerations

**Dynamic Folder Deletion Safety:**
- Risk: Session termination wipes directories on disk dynamically via string-concatenated folders (`sessions/${phone}`). If `phone` resolves to an empty value or contains directory traversal symbols (e.g., `..`), it could delete parent directories.
- Files: `core/SessionManager.js`, `index.js`, `handler/MasterHandler.js`
- Current mitigation: Basic check guards verifying that the resolved path is not the root sessions directory and contains the target phone string.
- Recommendations: Implement path containment checks to guarantee that target paths strictly reside within the designated subfolder (e.g., using `path.relative` checking if it starts with `..`).

**Local Plaintext Session Storage:**
- Risk: Baileys authentication states (`creds.json`) containing active tokens and WhatsApp keys are stored in plaintext on the local filesystem.
- Files: `sessions/`
- Current mitigation: None.
- Recommendations: Restrict read permissions on the `sessions/` folder to the node process owner and avoid logging any contents.

## Performance Bottlenecks

**Event Loop Blocking by Heavy Utilities:**
- Problem: The single Node.js thread handles all concurrent WebSocket socket connections. Running synchronous or CPU-heavy libraries (like `sharp`, `fluent-ffmpeg`, or `puppeteer-core`) in plugins will block the event loop.
- Files: `plugins/`
- Cause: Synchronous file operations, video rendering, and chromium challenge solutions block loop iterations.
- Improvement path: Offload heavy media manipulation and browser sessions to separate worker threads or external microservices.

## Scaling Limits

**SQLite & Filesystem Session Growth:**
- Current capacity: Efficient for <10 active sessions.
- Limit: Disk IOPS limits on the VPS and SQLite connection pool exhaustion will degrade response times when handling dozens of simultaneous users.
- Scaling path: Transition from SQLite to PostgreSQL/Redis for multi-session data caching and session management if user volume exceeds 50 sessions.

## Test Coverage Gaps

**Zero Test Coverage:**
- What's not tested: Core connection loops, message handlers, registration triggers, and subscription expiries have no unit tests.
- Files: Entire codebase.
- Risk: Future updates or dependency upgrades could silently break core features (like multi-session restoration or auto-delete loops).
- Priority: High.

---

*Concerns audit: 2026-07-16*
