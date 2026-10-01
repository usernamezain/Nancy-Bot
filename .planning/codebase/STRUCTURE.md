# Codebase Structure

**Analysis Date:** 2026-07-16

## Directory Layout

```text
Nancy-Bot/
├── index.js              # Entry Point: Bootstraps Nancy main socket & runs background tasks
├── config.js             # Configuration: Loads env vars and configures static system settings
├── settings.json         # Runtime Toggles: JSON file storing open_mode, maintenance settings, etc.
│
├── core/                 # Orchestration Core
│   ├── PluginLoader.js   # Scans and indexes modules under plugins/
│   └── SessionManager.js # Manages starting, stopping, and restoring user connections
│
├── handler/              # Message Event Handlers
│   ├── MasterHandler.js  # Main bot session command router
│   └── UserHandler.js    # Per-user sub-session command router
│
├── lib/                  # Utilities & Sub-libraries
│   ├── db/               # Database Dialect Configurations
│   │   ├── master.js     # Master SQLite Sequelize models
│   │   └── userDb.js     # User SQLite dynamic connection factory
│   │
│   ├── antilinkHelper.js  # Group anti-link detection
│   ├── autoReplyHelper.js # Dynamic reply triggers helper
│   ├── expiryChecker.js  # Background subscription monitoring tasks
│   ├── logger.js         # Pino logger configuration
│   ├── noiseFilter.js    # stdout/stderr log filters
│   ├── tracker.js        # GhostWatch tracking helpers
│   ├── utils.js          # Shared buffering/download utilities
│   └── vars.js           # Environment variable/config storage helper
│
├── plugins/              # Dynamic Commands Category Tree
│   ├── admin/            # Group administration plugins
│   ├── ai/               # AI plugins (OpenRouter integration)
│   ├── developer/        # Developer-only utilities
│   ├── downloader/       # Social media downloaders
│   ├── fun/              # Games and entertainment commands
│   ├── group/            # WhatsApp Group features
│   ├── media/            # Image/Video stickers and converters
│   ├── owner/            # Main bot owner administration plugins
│   ├── search/           # Search APIs (Google Images, Wiki, etc.)
│   ├── stalk/            # Username tracking/search plugins
│   └── utility/          # Utility plugins (business, notes, runtime, qr)
│
├── sessions/             # Baileys Authentication States (Wiped on logout)
│   ├── nancy_main/       # Primary bot session keys
│   └── [phone]/          # Approved user session keys
│
├── databases/            # Local SQLite files
│   ├── master.db         # Master database file
│   └── users/[phone].db  # Per-user isolated database files
│
└── templates/            # Development Templates
    └── plugin/
        └── index.js      # Reference plugin template
```

## Directory Purposes

**core/:**
- Purpose: Systems orchestration.
- Contains: Multi-session manager and dynamic plugin loader.
- Key files: `core/SessionManager.js`, `core/PluginLoader.js`

**handler/:**
- Purpose: Intercepts raw message events and forwards them to commands.
- Contains: Master and user handler routers.
- Key files: `handler/MasterHandler.js`, `handler/UserHandler.js`

**lib/:**
- Purpose: Helpers, databases, and background tasks.
- Contains: Database definition schemas, anti-link checkers, subscription checkers, and console print filter.
- Key files: `lib/db/master.js`, `lib/db/userDb.js`, `lib/expiryChecker.js`

**plugins/:**
- Purpose: House modular command triggers.
- Contains: Categorized subdirectories containing command files.

## Key File Locations

**Entry Points:**
- `index.js`: Boots the application and initializes the primary socket.

**Configuration:**
- `config.js`: Parses `.env` variables into structured modules.
- `settings.json`: Stores runtime toggles (loaded and written on command events).

**Core Logic:**
- `core/SessionManager.js`: Handles session states.
- `handler/MasterHandler.js`: Implements administrative commands.

**Testing:**
- Not applicable.

## Naming Conventions

**Files:**
- PascalCase for classes/factories (`SessionManager.js`, `MasterHandler.js`).
- camelCase for functional helpers (`utils.js`, `noiseFilter.js`, `userDb.js`).

**Directories:**
- lowercase for plugins and general folders (`core`, `handler`, `lib`, `plugins`).

## Where to Add New Code

**New Feature (Plugin Command):**
- Primary code: Copy `templates/plugin/index.js` to a new folder under `plugins/CATEGORY/PLUGIN_NAME/index.js`.
- Example: `plugins/downloader/youtube/index.js`.

**New Database Table (Master System):**
- Implementation: Add the Sequelize model in `lib/db/master.js` and list it in `initDatabase()`.

**New Database Table (Per-User System):**
- Implementation: Add the Sequelize model inside `getUserDb` factory in `lib/db/userDb.js`.

**Shared Utility Helper:**
- Implementation: Export the function in `lib/utils.js`.

## Special Directories

**sessions/:**
- Purpose: Stores sensitive cryptographic authentication keys.
- Generated: Yes.
- Committed: No (listed in `.gitignore`).

**databases/:**
- Purpose: Stores sqlite relational databases.
- Generated: Yes.
- Committed: No (listed in `.gitignore`).

---

*Structure analysis: 2026-07-16*
