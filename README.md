---
title: Nancy Bot Premium
emoji: 🤖
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# 🤍 Nancy Bot

> Multi-User WhatsApp Bot-as-a-Service | Powered by Mughal Dev

---

## What is Nancy?

Nancy is a WhatsApp bot that runs on one number and serves multiple users simultaneously. Each user pairs their personal WhatsApp number and gets a private bot session — like having their own personal assistant. The owner controls everything from WhatsApp.

## Quick Start (VPS)

```bash
# 1. Clone and install
git clone <your-repo>
cd Nancy-Bot
npm install

# 2. Configure
cp .env.example .env
# Edit .env with your details

# 3. Start
npm start
# → Bot will ask for pairing code on first run
# → Enter your phone number → Enter code in WhatsApp > Linked Devices
```

## How It Works

```
Nancy's Number (923124030056)
        ↓
Owner controls Nancy with commands
        ↓
Users send .register to get access
        ↓
Owner approves → User gets pairing code
        ↓
User pairs their OWN number → private session starts
        ↓
User has their own bot running on their number 🎉
```

## Folder Structure

```
Nancy-Bot/
├── index.js          ← Start here
├── config.js         ← Bot config (name, owner, prefix)
├── settings.json     ← Runtime toggle (open_mode etc.)
├── .env              ← Secrets
│
├── core/             ← Core systems
├── handler/          ← Message routing
├── lib/              ← Shared utilities + DB
├── plugins/          ← Bot commands (added one by one)
├── sessions/         ← WhatsApp sessions (auto-managed)
├── databases/        ← User data (auto-managed)
├── data/             ← Runtime JSON files
└── templates/        ← Plugin template for developers
```

## Adding a New Plugin

1. Copy `templates/plugin/index.js` to `plugins/CATEGORY/PLUGINNAME/index.js`
2. Fill in the template fields
3. Plugin auto-loads on next restart (no code changes needed)

See `templates/plugin/README.md` for full documentation.

## Owner Commands

| Command | What it does |
|---------|-------------|
| `.open` | Open Nancy to all users |
| `.close` | Restrict to owner only |
| `.users` | List all users + status |
| `.approve 923XX` | Approve a user |
| `.ban 923XX` | Ban a user |
| `.stats` | System stats |
| `.broadcast MSG` | Message all active users |
| `.expiry 923XX 30` | Set 30-day expiry for user |

## Planning Docs

All decisions, roadmap, and step tracking are in `.planning/`:
- `PROJECT.md` — What Nancy is and why
- `ROADMAP.md` — All phases and steps
- `STATE.md` — Current status + session log
- `phases/` — Per-phase step tracking

---
*Nancy Bot — Powered by Mughal Dev*
