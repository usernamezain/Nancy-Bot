# Nancy Bot — Agent Instructions
> This file tells AI agents (Gemini, Claude, etc.) how to work on this project.

## Project Overview
Nancy is a multi-user WhatsApp Bot-as-a-Service built on @whiskeysockets/baileys.
One bot number serves many users. Each user gets an isolated session and database.

## Key Rules for Agents

### 1. Always Check State First
Before doing anything, read `.planning/STATE.md` to know what phase is active and what was already done.

### 2. Follow the Roadmap
Phases are in `.planning/ROADMAP.md`. Never skip a phase. Each phase has a tracking file in `.planning/phases/`.

### 3. Plugin Rule — ALWAYS ASK FIRST
**Never add a plugin without the owner's explicit approval.**
When a plugin is requested:
1. Show the user what the plugin will do
2. Wait for "yes" or "go ahead"
3. Only then create it using the template at `templates/plugin/index.js`

### 4. Session Persistence is Sacred
The session system must ALWAYS use `useMultiFileAuthState`.
Sessions are stored in `sessions/PHONE/`.
On restart, ALL active sessions in the DB must be restored automatically.
Never break this — it's the core value of Nancy.

### 5. One Number Setup
Owner number = Bot number = 923124030056
The owner's real personal number (923121492602) IS Nancy's number.
There is no separate "Nancy SIM" — same number used for both.

### 6. Update State After Every Session
After any work session, update `.planning/STATE.md` with:
- What was done
- What decisions were made
- What is next

### 7. Use Pookie as Reference
The Pookie Bot at `../Panel Web/Whatsapp-bots/Pookie-Bot-master/Pookie-Bot-master/` has proven, working code.
Use its `lib/` modules as reference — especially tracker.js, autorun.js, chatlog.js, mirror.js.
Copy proven patterns, don't reinvent them.

## Folder Map

```
Nancy-Bot/
├── index.js              ← Boot: start Nancy session + restore all user sessions
├── config.js             ← Static config (owner, bot name, prefix)
├── settings.json         ← Runtime config (open_mode, expiry — changes without restart)
├── .env                  ← Secrets (never commit real values)
│
├── core/
│   ├── SessionManager.js ← Multi-session orchestrator
│   ├── UserRegistry.js   ← Master DB CRUD
│   └── OwnerCommands.js  ← .open/.close/.approve/.ban etc.
│
├── handler/
│   ├── MasterHandler.js  ← Messages on Nancy's own number
│   └── UserHandler.js    ← Messages on each user's paired session
│
├── lib/
│   ├── db/
│   │   ├── master.js     ← Sequelize master DB (user registry)
│   │   └── userDb.js     ← Per-user SQLite factory
│   ├── utils.js          ← Shared utilities
│   ├── tracker.js        ← Presence tracking
│   ├── autorun.js        ← Scheduled commands
│   ├── chatlog.js        ← Message logging
│   ├── mirror.js         ← Message forwarding
│   └── store.js          ← Per-user settings store
│
├── plugins/              ← Added ONE BY ONE with owner approval
│   ├── owner/            ← Only 923124030056 can trigger
│   ├── downloader/
│   ├── fun/
│   ├── group/
│   ├── media/
│   ├── search/
│   └── utility/
│
├── sessions/             ← DO NOT TOUCH — Baileys auth state
│   └── 923XXXXXX/
│
├── databases/            ← DO NOT TOUCH — SQLite files
│   ├── master.db
│   └── 923XXXXXX.db
│
├── data/                 ← Runtime data (JSON flat files)
│
└── templates/
    └── plugin/
        ├── index.js      ← Copy this when making a new plugin
        └── README.md     ← Document your plugin here
```

## Commands Reference

### Owner Commands (923124030056 only)
```
.open              → Open Nancy to all users
.close             → Close Nancy to owner only
.users             → List all registered users
.approve 923XX     → Approve a pending user
.reject 923XX      → Reject a pending user
.ban 923XX         → Ban a user + kill session
.unban 923XX       → Restore a banned user
.kick 923XX        → Disconnect session (can re-pair)
.expiry 923XX 30   → Set user expiry to 30 days
.broadcast <msg>   → Message all active users
.stats             → System statistics
```

### User Commands (any registered user)
```
.register          → Request access (on Nancy's number)
.pair              → Get pairing code (after approval)
.unpair            → Disconnect my session
.status            → Check my account status
.menu / .help      → Available commands
```
