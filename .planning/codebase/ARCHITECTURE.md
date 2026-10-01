# Architecture

**Analysis Date:** 2026-07-16

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                       Entry Point                           │
│                       `index.js`                            │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                 Session & Plugin Orchestration              │
├────────────────────────────┬────────────────────────────────┤
│       SessionManager       │          PluginLoader          │
│  `core/SessionManager.js`  │    `core/PluginLoader.js`      │
└────────────┬───────────────┴────────────────┬───────────────┘
             │                                │
      Spawns & Restores                       │ Imports Commands
             │                                │
             ▼                                ▼
┌─────────────────────────────────────────────────────────────┐
│                    Connection Socket Instances              │
├────────────────────────────┬────────────────────────────────┤
│    Primary Session (Nancy)  │     User Sessions (Sub-bots)   │
│  `sessions/nancy_main`     │     `sessions/{phone}`         │
└────────────┬───────────────┴────────────────┬───────────────┘
             │                                │
      Dispatches Messages              Dispatches Messages
             │                                │
             ▼                                ▼
┌────────────────────────────┐  ┌─────────────────────────────┐
│       MasterHandler        │  │         UserHandler         │
│ `handler/MasterHandler.js` │  │  `handler/UserHandler.js`   │
└────────────┬───────────────┘  └─────────────┬───────────────┘
             │                                │
       Reads/Writes                     Reads/Writes
             │                                │
             ▼                                ▼
┌────────────────────────────┐  ┌─────────────────────────────┐
│       Master Database      │  │      Per-User Database      │
│   `databases/master.db`    │  │ `databases/users/{phone}.db`│
└────────────────────────────┘  └─────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Bootloader | Initializes network sockets, custom DNS, Hugging Face web listener, filters log noise, and boots Nancy. | `index.js` |
| Session Manager | Orchestrates starting, stopping, and auto-restoring multiple concurrent user WhatsApp socket sessions. | `core/SessionManager.js` |
| Plugin Loader | Recursively walks the plugin directories to dynamically require, cache, and index commands/aliases. | `core/PluginLoader.js` |
| Master Handler | Handles messages incoming on Nancy's main number (Registration, pairing, and owner administration). | `handler/MasterHandler.js` |
| User Handler | Handles messages incoming on each user's paired personal session and triggers commands. | `handler/UserHandler.js` |
| Master Database | Sequelize schema defining master users registry, master messages, auto-replies, and catalog. | `lib/db/master.js` |
| User Database | Factory that spawns and caches Sequelize connections to isolated SQLite databases for each user. | `lib/db/userDb.js` |
| Ghost Tracker | Tracks outgoing messages and sender presences to trigger presence pings (GhostWatch). | `lib/tracker.js` |
| Expiry Checker | Periodically checks user expirations, sends 3-day warning alerts, and wipes expired sessions. | `lib/expiryChecker.js` |

## Pattern Overview

**Overall:** Multi-User Bot-as-a-Service (BaaS)

**Key Characteristics:**
- **Dynamic Multi-Sessioning:** Multiple independent WebSocket connections run simultaneously in a single process.
- **Database Isolation:** Per-user data is stored in separate, isolated SQLite databases.
- **Dynamic Plugin System:** Command routines are isolated into standard modules loaded at boot time.
- **Safe Session Cleanup:** Prevents recursive deletion issues of root directories during session logouts.

## Layers

**Orchestration Layer:**
- Purpose: Boots the primary instance, initializes database tables, and kicks off user sessions.
- Location: `index.js`, `core/SessionManager.js`, `core/PluginLoader.js`
- Depends on: `handler/`, `lib/db/`, `lib/`

**Handler Layer:**
- Purpose: Intercepts message updates, validates sender credentials, parses prefixes, and runs command modules.
- Location: `handler/MasterHandler.js`, `handler/UserHandler.js`
- Depends on: `core/PluginLoader.js`, `lib/db/`

**Data Layer:**
- Purpose: Dynamic connection factories and schemas for relational mapping via SQLite.
- Location: `lib/db/master.js`, `lib/db/userDb.js`

## Data Flow

### Master Message Flow

1. Message received on primary socket (`index.js:366`)
2. Evaluated against duplication cache and time limits (`index.js:374-389`)
3. Passed to master message router (`handler/MasterHandler.js:26`)
4. Access checks run based on `open_mode` and registry status (`handler/MasterHandler.js:117`)
5. If command prefix matches:
   - Evaluates dynamic plugin registry (`handler/MasterHandler.js:159`)
   - Or triggers static routing (e.g. `.pair`, `.approve`, `.ban`) (`handler/MasterHandler.js:185`)

### User Message Flow

1. Message received on a user's paired socket (`core/SessionManager.js:271`)
2. Duplicate checks and anti-spam filters run.
3. Routed to user handler (`handler/UserHandler.js:21`)
4. Intercepts auto-replies or processes custom command prefix loaded from user's isolated database (`handler/UserHandler.js:103`)
5. Invokes matching plugin or built-in command (`handler/UserHandler.js:166`)

**State Management:**
- Socket states are stored in memory inside `activeSessions` Maps.
- User authorization states are persisted via Baileys multi-file authentication on the local disk.
- User registration parameters and subscription expiries are managed in database tables.

## Key Abstractions

**Plugin Interface:**
- Purpose: Defines a standard contract for bot commands, handling access control guards and execution logic.
- Examples: `templates/plugin/index.js`
- Pattern: Strategy Pattern

**User Database Connection Caching:**
- Purpose: Pools active sqlite connections in a `Map` to prevent file lock contention and multiple handles to the same database.
- Examples: `lib/db/userDb.js:13`

## Entry Points

**Nancy Bootloader:**
- Location: `index.js`
- Triggers: Execution of `node index.js` (or npm start / PM2)
- Responsibilities: Pre-warms DNS cache, initializes HTTP Keep-Alive, syncs databases, registers plugins, boots main WhatsApp connection.

## Architectural Constraints

- **Single-Threaded Event Loop:** JavaScript single thread handles all WebSockets. High-CPU operations in plugins (like ffmpeg conversions or image manipulation) can block the event loop if not handled carefully.
- **File System Limits:** Large numbers of user sessions will grow both `sessions/` and `databases/` directories.
- **Directory Cleanup Safety:** Absolute paths must be resolved and checked against root directories before executing recursive deletions to prevent deleting the root `sessions/` folder.

## Anti-Patterns

### Recursive Directory Wiping

**What happens:** Using `fs.remove` or `rmSync` on path-concatenated session variables without resolving them and checking they are child directories.
**Why it's wrong:** Can lead to deleting the entire `sessions/` or workspace directory if variables resolve to blank or undefined.
**Do this instead:** Validate that the resolved directory contains the specific user phone number and does not equal the root sessions directory before deleting (see implementation in `core/SessionManager.js:55`).

## Error Handling

**Strategy:** Global rejection trapping coupled with local catch blocks.

**Patterns:**
- **Transient Network Filters:** Web socket and transport errors (e.g. `ECONNRESET`, `connection closed 408/515`) are caught in global handlers and filtered out from logging to keep output clean.
- **Silent Command Execution:** Plugins executing inside handlers are wrapped in try-catch structures to protect the socket loop from crashing on user input errors.

---

*Architecture analysis: 2026-07-16*
