# Coding Conventions

**Analysis Date:** 2026-07-16

## Naming Patterns

**Files:**
- Handlers and Core Managers use PascalCase (e.g., `SessionManager.js`, `MasterHandler.js`).
- Helper modules, utilities, and DB scripts use camelCase (e.g., `utils.js`, `noiseFilter.js`, `userDb.js`).

**Functions:**
- Use camelCase for all function names (e.g., `startSession()`, `getUserDb()`, `downloadMedia()`, `handleUserMessage()`).

**Variables:**
- Use camelCase for variables (e.g., `sessionDir`, `isStarting`, `reconnectTries`).
- UPPERCASE for configuration values and constants (e.g., `BOT_NUMBER`, `DEFAULT_EXPIRY_DAYS`).

**Types:**
- Database models defined in Sequelize use PascalCase (e.g., `User`, `Message`, `UserSetting`, `AutoReply`).

## Code Style

**Formatting:**
- 2-space indentation.
- Double quotes (`"`) used for strings in entry points and handlers, single quotes (`'`) preferred in static configuration and plugin templates.
- Strict semicolon usage at the end of statements.

**Linting:**
- Not enforced (no linter config present). Code quality is maintained through peer review and guidelines.

## Import Organization

**Order:**
1. Built-in Node modules (e.g., `fs`, `path`, `dns`, `http`).
2. Third-party packages (e.g., `@whiskeysockets/baileys`, `sequelize`, `axios`).
3. Local configuration files (e.g., `config.js`).
4. Local utilities and helpers (e.g., `lib/db/master`, `lib/utils`).

**Circular Dependency Mitigation:**
- Dynamic `require()` statements inside functions are preferred over top-level imports when modules cross-reference each other (e.g., `core/SessionManager.js` and `handler/MasterHandler.js` cross-import and use inline requirements).

## Error Handling

**Patterns:**
- Sockets and listeners are wrapped in `try...catch` loops to prevent server crashes.
- Global traps for `unhandledRejection` and `uncaughtException` in `index.js` swallow transient connection errors (e.g., `ECONNRESET`, `socket hang up`) but output fatal errors and exit with code `1`.
- Safe path validation and resolved check checks are run prior to recursive folder deletion.

## Logging

**Framework:**
- Pino (`pino`) logger set to `warn` level.
- Custom stdout/stderr filter hook in `lib/noiseFilter.js` intercepts and discards cryptographic logs containing patterns like `RegistrationId` or `pubKey`.
- User console logs use color escape codes for tracking events (e.g., `\x1b[36m[INCOMING USER]\x1b[0m`).

## Comments

**When to Comment:**
- Header banners demarcate sections (`// ── welcome message ──`).
- JSDoc comment headers denote function params, return types, and context.

---

*Convention analysis: 2026-07-16*
