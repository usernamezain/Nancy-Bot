# Nancy Bot — ROADMAP

## Milestone 1: Core Bot Foundation
> Goal: Nancy connects, sessions persist, owner controls work, users can register and pair.

---

### Phase 1 — Project Skeleton ✅ CURRENT
**Goal:** Folder structure, config, package.json, templates, .gitignore — everything a developer needs to orient themselves.

Steps:
- [x] Create folder structure
- [x] Initialize git
- [x] Write PROJECT.md, ROADMAP.md, STATE.md
- [x] Write GEMINI.md (agent instruction file)
- [x] Write package.json with all dependencies
- [x] Write .env with owner/bot config
- [x] Write config.js
- [x] Write settings.json (open_mode, expiry defaults)
- [x] Write .gitignore
- [x] Write README.md (developer guide)
- [x] Write plugin template (templates/plugin/)

Phase file: `.planning/phases/phase-01-skeleton.md`

---

### Phase 2 — Nancy Core Session
**Goal:** Nancy connects to WhatsApp using pairing code. Session is saved. Bot auto-reconnects on crash or restart without re-pairing.

Steps:
- [ ] index.js — boot Nancy's own session
- [ ] lib/logger.js — filtered pino logger (suppress libsignal noise like Pookie)
- [ ] lib/noiseFilter.js — stdout/stderr filter (Pookie's exact pattern)
- [ ] Pairing code flow — readline prompt for phone number
- [ ] useMultiFileAuthState → sessions/nancy_main/
- [ ] connection.update handler — reconnect with exponential backoff
- [ ] On connect → send startup message to owner

Phase file: `.planning/phases/phase-02-core-session.md`

---

### Phase 3 — Master Message Handler + Open/Close Mode
**Goal:** Nancy responds to messages. Open/close mode works. Closed = owner only. Open = everyone.

Steps:
- [ ] handler/MasterHandler.js — routes all messages on Nancy's number
- [ ] settings.json runtime toggle (open_mode true/false)
- [ ] Unknown user in closed mode → "Nancy is private" message
- [ ] .open / .close owner commands → toggle settings.json
- [ ] Welcome message for new users (open mode)
- [ ] Owner-only command guard (checks 923124030056)

Phase file: `.planning/phases/phase-03-open-close.md`

---

### Phase 4 — User Registry + Registration System
**Goal:** Users can .register. Owner gets notified. Owner can .approve / .reject / .ban. Master SQLite DB tracks all users.

Steps:
- [ ] lib/db/master.js — Sequelize + SQLite (master.db)
- [ ] User model — phone, status, accessType, registeredAt, approvedAt, expiresAt
- [ ] .register command → save to DB as pending → notify owner
- [ ] .approve PHONE → mark active → notify user
- [ ] .reject PHONE → mark rejected → notify user
- [ ] .ban PHONE → mark banned → kill session if active
- [ ] .unban PHONE → restore user
- [ ] .users → list all users with status table
- [ ] .stats → total users, active, pending, banned

Phase file: `.planning/phases/phase-04-user-registry.md`

---

### Phase 5 — Session Manager + Pairing
**Goal:** Approved users get pairing code. Their session starts. SessionManager handles all multi-session logic.

Steps:
- [ ] core/SessionManager.js — Map of active sessions, start/stop/restore
- [ ] .pair command → requestPairingCode(userPhone) → DM code to user
- [ ] User enters code → session opens → marked active in DB
- [ ] sessions/PHONE/ — per-user auth state directory
- [ ] databases/PHONE.db — per-user SQLite auto-created on first pair
- [ ] On bot restart → restoreAllSessions() → loop active users → reconnect
- [ ] .unpair → disconnect user session
- [ ] .kick PHONE → force disconnect (they can re-pair)

Phase file: `.planning/phases/phase-05-session-manager.md`

---

### Phase 6 — Per-User Message Handler + Expiry
**Goal:** Each user's session has isolated command routing. Expiry system kills expired sessions.

Steps:
- [ ] handler/UserHandler.js — per-user message routing (own prefix, own DB)
- [ ] lib/db/userDb.js — per-user SQLite factory (returns Sequelize instance)
- [ ] Expiry checker — on startup + every 6 hours, check expiresAt → kill expired
- [ ] .expiry PHONE DAYS — set/extend user expiry
- [ ] User gets DM 3 days before expiry warning
- [ ] User gets DM on expiry — "Your Nancy access has expired"
- [ ] .broadcast MSG — send to all active users

Phase file: `.planning/phases/phase-06-user-handler.md`

---

### Phase 7 — First Plugins (menu, ping, help)
**Goal:** Users can type .menu, .ping, .help. Plugin loader works. Template pattern established.

Steps:
- [ ] core/PluginLoader.js — recursive dir scan, loads all plugins
- [ ] plugins/utility/ping/index.js — .ping → Pong! latency
- [ ] plugins/utility/help/index.js — .help → usage guide
- [ ] plugins/utility/menu/index.js — .menu → categorized command list
- [ ] plugins/utility/runtime/index.js — .runtime → uptime
- [ ] Confirm plugin template works, docs match

Phase file: `.planning/phases/phase-07-first-plugins.md`

---

### Phase 8 — VPS Deploy (Hostinger)
**Goal:** Nancy runs 24/7 on Hostinger VPS. Auto-restarts on crash. Starts on server reboot.

Steps:
- [ ] ecosystem.config.js — PM2 config
- [ ] .env.example — VPS setup guide
- [ ] DEPLOY.md — step-by-step SSH deployment guide
- [ ] pm2 startup — auto-start on reboot
- [ ] Test full flow on VPS

Phase file: `.planning/phases/phase-08-vps-deploy.md`

---

## Plugin Roadmap (After Milestone 1)
> Each plugin added one by one — owner approves before adding.

- [ ] sticker (image/video → WebP)
- [ ] antidelete (in-memory store, notify owner)
- [ ] autoreact (emoji mood reactions)
- [ ] downloader: youtube, tiktok, instagram, spotify
- [ ] group tools: kick, tag, welcome, antilink
- [ ] AI chat (OpenRouter)
- [ ] tracker (presence/online ping/ghost watch)
- [ ] autorun (scheduled commands)
- [ ] mirror (forward messages)
- [ ] More on request...
