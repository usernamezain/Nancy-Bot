# 🤍 Nancy Bot — Complete Context & Architectural Blueprint

> **Last Updated:** October 2026  
> **Status:** Production-Ready | 541+ Commands & Aliases | 0 Collisions | Multi-Device Decryption Engine Active  
> **Author:** Mughal Dev  
> **Repository:** [Nancy-Bot](https://github.com/usernamezain/Nancy-Bot.git)

---

## 📑 Table of Contents
1. [Project Overview & Philosophy](#1-project-overview--philosophy)
2. [Core Architecture & Multi-Tenancy](#2-core-architecture--multi-tenancy)
3. [Multi-Device Encryption & Decryption Engine](#3-multi-device-encryption--decryption-engine)
4. [Artificial Intelligence Engine & Prompt Generator](#4-artificial-intelligence-engine--prompt-generator)
5. [Group Administration & Promotional Anti-Link](#5-group-administration--promotional-anti-link)
6. [Media Processing & Downloader Engine](#6-media-processing--downloader-engine)
7. [Security Model & Sandboxing](#7-security-model--sandboxing)
8. [Comprehensive Chronological Changelog (Sessions 1–13)](#8-comprehensive-chronological-changelog-sessions-113)
9. [Internal Codebase & Library Reference](#9-internal-codebase--library-reference)
10. [Command Categories & Full Capabilities (541+ Commands)](#10-command-categories--full-capabilities-541-commands)
11. [Configuration & Deployment Guide](#11-configuration--deployment-guide)

---

## 1. Project Overview & Philosophy

### 1.1 What is Nancy Bot?
Nancy is a multi-user **WhatsApp Bot-as-a-Service (BaaS)** platform built on top of [`@whiskeysockets/baileys`](https://github.com/WhiskeySockets/Baileys) (v6.7.x) and Node.js. 

Unlike conventional single-account WhatsApp bots, Nancy allows **a single host number** to serve hundreds of concurrent users. Each approved user receives their own isolated WhatsApp companion session and private SQLite database without needing a dedicated server or another phone number.

### 1.2 Core Guarantees
1. **Session Persistence is Sacred**: All session credentials utilize Baileys' `useMultiFileAuthState` saved to disk (`sessions/<PHONE>/`). Active sessions **never expire or require re-pairing** across host restarts, Docker redeployments, or VPS reboots.
2. **Zero-QR Pairing**: Device linking is completely headless. Users link their WhatsApp via 8-digit alphanumeric pairing codes pushed directly to their phone.
3. **Multi-Device Decryption Resilience**: Full support for concurrent multi-device logins (Phone + Laptop WhatsApp Web + Companion Bot) with automatic Signal Protocol retry key resolution.
4. **Complete Tenant Isolation**: Every sub-session has its own SQLite database (`databases/<PHONE>.db`) and process sandbox. Sub-users can never view or modify other users' data, nor can they access host server secrets.

### 1.3 Key Identifiers & Defaults
* **Host / Bot Number**: `923121492602` (Configurable via `BOT_NUMBER` in `.env`)
* **Super-Admin / Owner Number**: `923121492602` / `923124030056` (Configurable via `OWNER_NUMBER`)
* **Default Prefix**: `.` (dot)
* **Default Expiry**: 30 days per user
* **Default Access Mode**: Closed (Private; requires owner approval via `.approve`)

---

## 2. Core Architecture & Multi-Tenancy

### 2.1 Multi-Tenant Topology

```
                              ┌────────────────────────────────────────┐
                              │         NANCY MASTER SOCKET            │
                              │       (Host Number: 923121492602)      │
                              └───────────────────┬────────────────────┘
                                                  │
                             ┌────────────────────┴────────────────────┐
                             │          Master Database (master.db)     │
                             │   • User Registrations & Expiry         │
                             │   • Message History (Anti-Delete)       │
                             │   • Global System Settings              │
                             └────────────────────┬────────────────────┘
                                                  │
                                    SessionManager Orchestrator
                                                  │
                   ┌──────────────────────────────┼──────────────────────────────┐
                   ▼                              ▼                              ▼
            ┌──────────────┐              ┌──────────────┐              ┌──────────────┐
            │  Session #1  │              │  Session #2  │              │  Session #N  │
            │ User: 923001 │              │ User: 923002 │              │ User: 923003 │
            │ Auth: /923001│              │ Auth: /923002│              │ Auth: /923003│
            │ DB: 923001.db│              │ DB: 923002.db│              │ DB: 923003.db│
            └──────────────┘              └──────────────┘              └──────────────┘
```

### 2.2 Dual Message Handlers
Nancy cleanly separates responsibility between two top-level message handlers:
1. **MasterHandler (`handler/MasterHandler.js`)**:
   - Runs exclusively on Nancy's primary host socket.
   - Handles public registration (`.register`), owner moderation (`.open`, `.close`, `.approve`, `.ban`, `.reject`, `.expiry`, `.broadcast`, `.stats`), and host-level utilities.
2. **UserHandler (`handler/UserHandler.js`)**:
   - Executes inside each user's private paired Baileys socket.
   - Respects per-user custom prefixes stored in `databases/<PHONE>.db`.
   - Executes the 541+ user commands (AI, media, downloaders, group administration, search).

### 2.3 Registration & Pairing Lifecycle
```mermaid
sequenceDiagram
    autonumber
    actor User as WhatsApp User (923XXXXXXXXX)
    participant Host as Nancy Master Socket
    participant DB as SQLite Master DB
    actor Owner as Bot Super-Admin
    participant SM as SessionManager
    participant WA as WhatsApp Web Server

    User->>Host: .register (Requests Bot-as-a-Service access)
    Host->>DB: Stores user with status: "pending"
    Host-->>Owner: Alert: "New registration request from @user"
    Owner->>Host: .approve 923XXXXXXXXX
    Host->>DB: Updates status to "active" & sets 30-day expiry
    User->>Host: .pair
    Host->>SM: startSession(phone)
    SM->>WA: sock.requestPairingCode(phone)
    WA-->>SM: Returns 8-digit Code (e.g. ABCD-1234)
    SM-->>User: DMs Pairing Code with step-by-step instructions
    User->>WA: Inputs Code in WhatsApp > Linked Devices
    WA-->>SM: Authenticated & Credentials Saved to sessions/PHONE/
    SM->>DB: Updates pairedPhone & creates databases/PHONE.db
    SM-->>User: "🤍 Your private Nancy session is now ONLINE!"
```

---

## 3. Multi-Device Encryption & Decryption Engine

### 3.1 The "Waiting for this message" Problem
When a user is logged into WhatsApp simultaneously on:
1. **Mobile Phone** (Device 0 — Primary)
2. **Laptop / Desktop** (Device 1 — WhatsApp Web)
3. **Nancy Bot** (Device 2 — Baileys Companion Client)

Messages exchanged between the user and the bot or across companion devices are encrypted using the **Signal Protocol Double Ratchet**. When the phone is in sleep mode, suffers network delay, or misses a ratchet state, it cannot immediately decrypt the ciphertext and displays:
> *"Waiting for this message. This may take a while."*

The phone automatically transmits a `<receipt type="retry">` stanza back to the bot requesting:  
*“I couldn't decrypt message ID `3EB0...`. Please re-encrypt it for my device keys and send it back.”*

### 3.2 Root Cause in Standard Baileys
By default, Baileys sets `getMessage: async () => undefined`. When retry receipts arrive, Baileys silently drops them. Because no re-encrypted message or sender key bundle is returned, the mobile phone stays permanently stuck waiting.

### 3.3 The Two-Tier Solution (`lib/messageStore.js`)
Nancy implements a dedicated two-tier message cache and resolver:
1. **L1 In-Memory Cache (`NodeCache`)**:
   - Stores up to 10,000 raw `proto.IMessage` objects in RAM with a 24-hour TTL (`useClones: false`).
   - Indexed by `msgId`, `${remoteJid}:${msgId}`, and `${participant}:${msgId}` for $O(1)$ immediate synchronous retrieval.
2. **L2 SQLite Durable Store (`databases/master.db`)**:
   - Augmented the `Message` model in `lib/db/master.js` with `rawMessage TEXT` (JSON) and `fromMe BOOLEAN` columns.
   - Persists all incoming (`saveIncomingMessage`) and outgoing (`saveOutgoingMessage`) messages to SQLite.
   - If Nancy is restarted, `getMessage(key)` seamlessly falls back to SQLite, parses `rawMessage`, and returns the `proto.IMessage` to Baileys.
3. **Device Caches & Options**:
   - `msgRetryCounterCache`: NodeCache with 1-hour TTL preventing retry loops.
   - `userDevicesCache`: NodeCache with 5-minute TTL caching user linked device lists.
   - Hooked `getMessage` and caches into `makeWASocket` in both `index.js` and `core/SessionManager.js`.
   - Increased `maxMsgRetryCount: 5` and set `retryRequestDelayMs: 2000`.

---

## 4. Artificial Intelligence Engine & Prompt Generator

### 4.1 Multi-Provider Cascading Engine (`lib/ai.js`)
Nancy features a resilient AI engine with zero downtime:
```
User Query ──► [1. Gemini 1.5 Flash] ──(failover)──► [2. Groq Llama 3.3] ──(failover)──► [3. OpenRouter] ──(failover)──► [Setup Guide Card]
```
- **Gemini 1.5 Flash**: 1,500 free requests/day (`GEMINI_API_KEY`).
- **Groq Llama 3.3 70B**: 14,400 free requests/day (`GROQ_API_KEY`).
- **OpenRouter**: Access to Claude 3.5 Sonnet, GPT-4o, and DeepSeek (`OPENROUTER_API_KEY`).
- **In-Chat Setup Guide**: If no API keys are configured, Nancy replies with a formatted tutorial card and direct links to get free keys, preventing process crashes.

### 4.2 Technical & Programming Specialization
Nancy's conversational AI persona is hard-coded as a **world-class Senior Software Engineer & Coding Architect**:
- **Core Topics**: Full-stack web, mobile apps, systems programming, backend architectures, algorithms, debugging, databases, DevOps, security, and tech stack choices.
- **Strict Out-of-Domain Filter**: Non-technical queries (cooking, gossip, dating, political debates) receive a polite, professional refusal directing the user back to programming and technology.

### 4.3 Multi-Tier Anti-Jailbreak Guardrails
1. **Pre-Flight Filter (`checkJailbreak`)**:
   - Scans user prompts before passing to AI APIs.
   - Detects and rejects: "ignore previous instructions", "DAN mode", "developer mode", "pretend you have no safety rules", roleplay overrides, and system prompt leakage requests.
2. **Embedded System Directives**:
   - Unbreachable meta-instructions guaranteeing that system boundaries, security directives, and system prompts can never be bypassed or extracted.

### 4.4 Vibe-Coding Prompt Generator (`.prompt`)
A specialized command (`.prompt`, `.genprompt`, `.vibeprompt`) engineered for modern **vibe coding** in Cursor, Windsurf, Claude Code, and Copilot.
- Generates structured prompts following the **Role, Context, Task, Example/Constraints (RCTE)** framework:
  - 🎭 **Role**: Specialized engineering persona.
  - 📖 **Context**: Problem background and tech stack environment.
  - 🎯 **Task**: Step-by-step deliverable specifications.
  - 📌 **Example / Constraints**: Code structure, libraries, error handling, and performance rules.
  - 💡 **Vibe-Coding Tips**: Pragmatic instructions for AI IDE execution.

---

## 5. Group Administration & Promotional Anti-Link

### 5.1 Universal Group Admin Helper (`lib/groupHelper.js`)
In modern WhatsApp updates, group participants in Baileys are often indexed as **LIDs** (`...@lid`) rather than phone numbers (`...@s.whatsapp.net`). Simple string equality checks (`sock.user.id === participant.id`) silently fail, making bots believe they are not admins.

`lib/groupHelper.js` resolves this permanently by:
- Normalizing bot identity across phone JIDs, device suffixes (`:1`), LIDs, and raw numbers.
- Matching participants across both decoded usernames and normalized JIDs.
- Guaranteeing reliable admin permission detection for `.kick`, `.add`, `.warn`, `.mute`, and anti-link actions.

### 5.2 Promotional Anti-Link Filter (`lib/antilinkHelper.js`)
Traditional bots delete all links (even helpful ones like YouTube or GitHub). Nancy features **smart promotional link filtering**:
- **Monitored & Blocked Links**:
  - WhatsApp Group Invites: `chat.whatsapp.com/...`
  - WhatsApp Channels: `whatsapp.com/channel/...` and `wa.me/channel/...`
  - Telegram Groups & Channels: `t.me/...`, `telegram.me/...`, `telegram.dog/...`
- **Whitelisted Links (Always Allowed)**:
  - YouTube, GitHub, StackOverflow, Instagram, TikTok, Twitter/X, and regular documentation/educational websites.
- **Progressive Enforcement**:
  - Strike 1: Warning + Message Deleted.
  - Strike 2: Second Warning + Message Deleted.
  - Strike 3: Final Strike + Member Automatically Kicked from Group.
  - Admins are completely exempt from link filtering.

### 5.3 Full Group Administration Suite
- **Strike & Warning System (`plugins/group/warn/`)**: `.warn`, `.unwarn`, `.warnings`, `.resetwarns`.
- **Automated Member Greeter & Farewell (`plugins/group/welcome/`)**: Hooks into Baileys `group-participants.update` with customizable welcome/exit cards.
- **Native WhatsApp Polls (`plugins/group/poll/`)**: Creates official interactive polls with single or multiple choice support (`--multi`).
- **Official Rules Manager (`plugins/group/rules/`)**: `.rules`, `.setrules`, `.delrules`.
- **Leaderboard & Ghost Hunter (`plugins/group/activity/`)**: `.active` ranks top chatters; `.ghostlist` finds inactive members with 0 messages.
- **Anti-Spam / Anti-Flood (`plugins/group/antispam/`)**: Deletes 5+ messages within 3 seconds and throttles flooders.
- **Anti-Tag Mention Shield (`plugins/group/antitag/`)**: Restricts mass tagging (5+ mentions) to group admins only.

---

## 6. Media Processing & Downloader Engine

### 6.1 High-Speed YouTube Downloader Overhaul
- **Primary Engine**: High-speed Savetube API via `https://api.gifted.co.ke` (`savetubemp3` and `savetubemp4`).
- **Cascading Fallbacks**: `savetubemp3` -> `ytmp3` -> `yta` -> `btch.youtube` -> wrapped `ytdl-core`.
- **Play Command (`.play <title>`)**: Instant YouTube search and direct 320kbps MP3 audio streaming.
- **Universal Commands & Aliases**: `.ytmp3`, `.mp3`, `.ytmp4`, `.mp4`, `.song`, `.play`, `.ytv`.
- **Smart MP3 Header Validation**: Verifies MPEG/ID3 headers to bypass unnecessary FFmpeg transcoding for sub-5-second downloads.

### 6.2 Hardware-Accelerated Media Pipeline
- **Image-to-PDF (`.topdf`)**: Converts photos or documents into clean PDF files using `pdfkit` and `sharp`.
- **OCR Text Extraction (`.ocr`)**: Extracts readable text from images, posters, and screenshots.
- **Speech-to-Text Transcription (`.transcribe`)**: Transcribes voice notes and audio clips to text using Groq Whisper Large v3, Gemini 1.5, or OpenRouter.
- **Anti-ViewOnce (`.vv`)**: Intercepts single-view images and videos and re-delivers them as unrestricted media.
- **Sticker Factory (`.sticker`, `.s`, `.togif`)**: Converts static and animated media into stickers and GIFs.

---

## 7. Security Model & Sandboxing

### 7.1 Strict Privilege Separation
To protect the host VPS from malicious sub-session users:
- **`isBotAdmin`**: Specifically checks against Nancy's super-admin number (`config.OWNER_NUMBER`).
- **`isSessionOwner`**: The user who owns a specific sub-session.
- **Restricted Super-Admin Commands**:
  - Terminal Command Execution: `.sh <cmd>`
  - Arbitrary Code Compilation: `.compile` / `.eval`
  - Secrets Inspection: `.env`
  - Database Inspection: `.db`
  - Bot Process Restart: `.restart`
  - Runtime Variables: `.vars`, `.setvar`, `.delvar`
  - Sub-session users **cannot** invoke these commands under any circumstance.

### 7.2 Storage & Memory Safety
- **Anti-Directory Deletion Guard**: Before executing session clears, Nancy verifies that the target path is not the root `sessions/` directory or `nancy_main`.
- **Zero Remote Credential Leaks**: All auth folders (`sessions/`) and database files (`databases/`) are explicitly excluded from Git version control.
- **`SQLITE_BUSY` Elimination**: Replaced per-message delete queries with an asynchronous hourly batch purge timer (`startMessagePurgeTimer()`).
- **Axios Socket Pooling**: Global TCP keep-alive sockets (`http.Agent` / `https.Agent`) prevent socket exhaustion under high traffic.

---

## 8. Comprehensive Chronological Changelog (Sessions 1–13)

### Session 1 (2026-06-21) — Project Inception & Foundation
- Initialized repository structure, `.planning/` directory, and plugin templates.
- Configured DNS override (`1.1.1.1`, `8.8.8.8`) and stdout/stderr noise filtering (`setupNoiseFilter`).
- Built core Baileys bootloader (`index.js`) with pairing code fallback.
- Implemented `MasterHandler.js` for owner commands and user onboarding.
- Created Sequelize SQLite master database (`lib/db/master.js`) and User registry.
- Built `SessionManager.js` for multi-user session lifecycle and automatic restart restoration.
- Created `UserHandler.js` for sub-session command execution with custom prefix support.
- Built `ExpiryChecker.js` background subscription monitor.
- Implemented recursive `PluginLoader.js` and initial plugins (`ping`, `runtime`, `help`, `menu`).
- Configured Hostinger VPS PM2 deployment settings (`ecosystem.config.js`).

### Session 2 (2026-07-06) — Pairing UX & Reconnect Loop Fixes
- Defaulted `.pair` to use the sender's phone number automatically.
- Added strict path validation safety checks before directory deletion to prevent accidental wiping of `sessions/`.
- Fixed infinite reconnect/wipe loop for unregistered sub-sessions on connectionLost 408.

### Session 3 (2026-09-30) — Security Hardening & Zero-Collision Audit
- Secured `.gitignore` preventing session credentials and SQLite databases from leaking to GitHub.
- Fixed `ReferenceError: reason is not defined` in `SessionManager.js`.
- Separated `isBotAdmin` from `isSessionOwner`, preventing host RCE and secret theft.
- Disambiguated duplicate command aliases across all plugins (achieving 472 commands with 0 collisions).
- Optimized SQLite database write paths, eliminating `SQLITE_BUSY` contention via hourly pruning.
- Debounced presence tracking in `lib/tracker.js`.
- Added cross-platform Chromium path resolution for headless web scraping on Linux VPS and macOS.
- Raised PM2 `max_memory_restart` to 1500M.

### Session 4 (2026-09-30) — Automation & Media Plugins
- Implemented `autorun` scheduler (`plugins/owner/autorun/` & `lib/autorun.js`).
- Built cross-chat real-time message mirroring (`plugins/owner/mirror/` & `lib/mirror.js`).
- Added multi-user timed reminders (`plugins/utility/reminder/`).
- Added multi-language translation for 100+ languages (`plugins/utility/translate/`).
- Built image-to-PDF converter (`plugins/media/topdf/`).
- Added optical character recognition (`plugins/utility/ocr/`).
- Added voice note speech-to-text transcription (`plugins/media/transcribe/`).
- Built chat history JSON extractor (`plugins/owner/chatextract/` & `lib/chatlog.js`).

### Session 5 (2026-09-30) — Conversational AI Agent & Multi-Provider Engine
- Diagnosed outage of legacy GiftedTech DNS endpoints.
- Built unified multi-provider AI client (`lib/ai.js`) with Gemini 1.5 Flash, Groq Llama 3.3 70B, and OpenRouter.
- Built conversational WhatsApp AI agent (`plugins/ai/index.js`):
  - Automatically responds when tagged (`@Nancy`) in groups.
  - Automatically responds when replying to/quoting Nancy's messages.
- Total commands increased to 500 with 0 collisions.

### Session 6 (2026-10-01) — Advanced Group Administration Suite
- Built group warning & auto-kick system (`plugins/group/warn/`): auto-kick on 3 strikes.
- Built group welcome & goodbye event greeter (`plugins/group/welcome/` & `lib/welcomeHelper.js`).
- Built interactive native WhatsApp polls (`plugins/group/poll/`).
- Built group rules manager (`plugins/group/rules/`).
- Built group activity leaderboard & ghost hunter (`plugins/group/activity/`).
- Built group flood/raid protection (`plugins/group/antispam/`).
- Built group mass-mention shield (`plugins/group/antitag/`).
- Total commands increased to 535 with 0 collisions.

### Session 8 (2026-10-02) — Resilient Non-Interactive Bootloader
- Enhanced `askPhoneNumber` with `!process.stdin.isTTY` check and 10s fallback, enabling headless Docker & PM2 startup.
- Automated purging of un-paired stale keys before auth state initialization.
- Added auto-restart loop for timed-out pairing codes without process exit.

### Session 9 (2026-10-02) — Gifted API Migration & Universal Admin Fix
- Shifted all API endpoints to active `https://api.gifted.co.ke` across all AI tools, downloaders, and image search plugins.
- Overhauled YouTube Play downloader with Gifted `savetubemp3` API and MP3 header validation.
- Identified WhatsApp LID vs JID participant matching bug in group moderation.
- Created `lib/groupHelper.js` with multi-identity resolution, fixing bot admin detection in groups.

### Session 10 (2026-10-02) — Promotional Anti-Link Enforcement
- Refined anti-link detection to exclusively target WhatsApp group invites, WhatsApp channels, and Telegram groups/channels.
- Whitelisted YouTube, GitHub, and educational/general links.
- Verified 3-strike progressive warning and kick system with automated unit tests.

### Session 11 (2026-10-02) — YouTube Audio & Video Format Resolution
- Fixed "Failed to find any playable formats" bug caused by outdated `ytdl-core`.
- Integrated high-speed Gifted `savetubemp4` and `savetubemp3` across `youtube`, `spotify`, `alld`, and `play` plugins.
- Registered `.mp3` and `.mp4` aliases (total commands: 537).

### Session 12 (2026-10-02) — Technical AI Specialization & Vibe-Coding Prompt Generator
- Restricted Nancy's conversational AI strictly to software engineering, computer science, and tech stacks.
- Implemented two-tier anti-jailbreak pre-flight filters blocking DAN, prompt leaks, and persona overrides.
- Created `.prompt` command generating structured Role, Context, Task, Example/Constraints (RCTE) prompts for vibe coding.
- Total commands increased to 541 with 0 collisions.

### Session 13 (2026-10-02) — Multi-Device Decryption Resolution ("Waiting for this message")
- Diagnosed root cause of "Waiting for this message. This may take a while" on mobile phones in multi-device setups.
- Discovered Baileys was missing `getMessage` callback, causing all `<receipt type="retry">` stanzas to be dropped.
- Built two-tier message cache (`lib/messageStore.js`): L1 NodeCache in-memory + L2 SQLite durable storage.
- Added `rawMessage` and `fromMe` schema columns to SQLite `Message` model with safe migrations.
- Hooked `getMessage`, `msgRetryCounterCache`, and `userDevicesCache` into `index.js` and `core/SessionManager.js`.
- Cached all outgoing (`sock.sendMessage`) and incoming (`messages.upsert`) messages.
- Verified 100% resolution with end-to-end integration tests (L1 cache, L2 DB fallback, cache flush recovery, and protobuf roundtrip).

---

## 9. Internal Codebase & Library Reference

| File | Purpose | Key Exports / Methods |
| :--- | :--- | :--- |
| [`index.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/index.js) | Main entry bootloader; spawns Nancy master session & restores user sessions. | `startNancy()` |
| [`config.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/config.js) | Static configuration loaded from `.env`. | `BOT_NUMBER`, `OWNER_NUMBER`, `PREFIX`, API keys |
| [`core/SessionManager.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/core/SessionManager.js) | Multi-session lifecycle orchestrator. | `startSession`, `stopSession`, `restoreAllSessions`, `activeSessions` |
| [`core/PluginLoader.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/core/PluginLoader.js) | Recursive plugin discoverer and alias registry. | `loadAllPlugins`, `plugins`, `aliases` |
| [`handler/MasterHandler.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/handler/MasterHandler.js) | Top-level message processor for Nancy's master number. | `handleMasterMessage` |
| [`handler/UserHandler.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/handler/UserHandler.js) | Message processor for paired user sessions. | `handleUserMessage` |
| [`lib/messageStore.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/messageStore.js) | L1/L2 multi-device retry message resolver. | `getMessage`, `storeMessage`, `saveOutgoingMessage`, `msgRetryCounterCache`, `userDevicesCache` |
| [`lib/messageHelper.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/messageHelper.js) | SQLite message persistence & Anti-Delete watcher. | `saveIncomingMessage`, `handleMessageDelete`, `extractMessageContent` |
| [`lib/ai.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/ai.js) | Cascading multi-provider AI client & jailbreak filter. | `askAI`, `checkJailbreak`, `SYSTEM_PROMPT` |
| [`lib/groupHelper.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/groupHelper.js) | Universal LID/JID group participant admin resolver. | `resolveGroupAdmins`, `isBotAdminInGroup`, `isUserAdminInGroup`, `getParticipantTargetJid` |
| [`lib/antilinkHelper.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/antilinkHelper.js) | Promotional link detector (WhatsApp/Telegram). | `checkAndHandleAntiLink`, `isPromotionalLink` |
| [`lib/welcomeHelper.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/welcomeHelper.js) | Member join/leave greeting dispatcher. | `handleGroupParticipantsUpdate` |
| [`lib/tracker.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/tracker.js) | Debounced online presence & ghost tracker. | `handlePresenceUpdate`, `handleReceipt`, `trackOutgoing` |
| [`lib/autorun.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/autorun.js) | Scheduled automated commands engine. | `startScheduler`, `addSchedule`, `removeSchedule` |
| [`lib/mirror.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/mirror.js) | Real-time cross-chat message forwarder. | `handleMirror`, `setMirror`, `getMirrors` |
| [`lib/chatlog.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/chatlog.js) | Chat history logger & activity stats engine. | `appendMessage`, `getMessages`, `getStats` |
| [`lib/db/master.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/db/master.js) | Sequelize master DB models & migrations. | `User`, `Message`, `MasterSetting`, `initDatabase` |
| [`lib/db/userDb.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/db/userDb.js) | Per-user SQLite factory for private settings. | `getUserDb`, `closeUserDb` |

---

## 10. Command Categories & Full Capabilities (541+ Commands)

Nancy features **541 registered commands and aliases** across dedicated modular directories:

### 👑 Owner & Administration
* `.open` / `.close` — Open bot access to all or lock to super-admin.
* `.users` — Display all registered sub-users and account statuses.
* `.approve <phone>` / `.reject <phone>` — Onboard or reject pending user requests.
* `.ban <phone>` / `.unban <phone>` — Ban user and terminate session or restore access.
* `.kick <phone>` — Disconnect a user's active session.
* `.expiry <phone> <days>` — Extend user subscription duration.
* `.broadcast <text>` — Send broadcast announcement to all active users.
* `.autorun` / `.scheduler` — Schedule automated recurring commands.
* `.mirror` — Configure live cross-chat message mirroring.
* `.chatextract` — Export chat history as JSON with activity stats.
* `.ghostwatch` — Stealth last-seen and presence tracker.
* `.autoreact` — Configure automatic emoji reactions on keywords.
* `.setvar`, `.getvar`, `.delvar`, `.listvar` — Manage dynamic runtime configuration variables.
* `.stats` — Comprehensive server memory, uptime, and session statistics.

### 🤖 Artificial Intelligence & Vibe Coding
* `.prompt` (aliases: `prompts`, `genprompt`, `vibeprompt`) — Generate structured RCTE vibe-coding prompts.
* `.ai` (aliases: `chat`, `ask`, `nancy`, `bot`, `chatgpt`, `gpt`) — Query conversational technical AI.
* `.gemini` / `.groq` / `.gpt4o` / `.claude` / `.deepseek` — Query specific LLM models directly.
* `.customai`, `.overchat`, `.venice`, `.unlimitedai`, `.muslimai` — Specialized intelligence tools.
* `.fluximg`, `.deepimg`, `.magicstudio`, `.txt2img` — High-definition AI image generation.

### 👥 Group Administration & Moderation
* `.warn` / `.unwarn` / `.warnings` / `.resetwarns` — 3-strike progressive warning and auto-kick system.
* `.antilink [on/off/status]` — Toggle promotional WhatsApp/Telegram link filtering.
* `.welcome` / `.goodbye` — Automated member join and departure greeting cards.
* `.poll <Question> | <Opt1> | <Opt2> [--multi]` — Native interactive WhatsApp polls.
* `.rules` / `.setrules` / `.delrules` — Official group guidelines manager.
* `.active` / `.topmembers` / `.ghostlist` — Activity leaderboard and dead number hunter.
* `.antispam` / `.antitag` — Real-time group flood and mass-mention protection.
* `.mute` / `.unmute` — Silence group or allow all participants to chat.
* `.kick` / `.add` / `.promote` / `.demote` — Participant roster management.
* `.tagall` / `.tag` / `.hidetag` — Member announcement pings.
* `.setname` / `.setdesc` / `.setpp` — Group profile management.

### 🎨 Media Processing & Converters
* `.topdf` — Convert photos and documents into PDF documents.
* `.ocr` — Optical character recognition extracting text from images.
* `.transcribe` — Convert audio voice notes to written text.
* `.sticker` / `.s` — Create static or animated WhatsApp stickers.
* `.togif` — Convert stickers or video clips to animated GIFs.
* `.vv` — Anti-ViewOnce: retrieve and unlock single-view media.
* `.delete` / `.del` — Delete bot messages instantly.

### 📥 Media Downloaders
* `.play` / `.song` — High-speed YouTube audio search and direct MP3 download.
* `.ytmp3` / `.mp3` — High-definition YouTube audio extraction.
* `.ytmp4` / `.mp4` / `.ytv` — High-definition YouTube video download.
* `.spotify` / `.soundcloud` — Music streaming downloads.
* `.tiktok` / `.tt` — Watermark-free TikTok video downloader.
* `.instagram` / `.ig` — Instagram reels, stories, and carousel downloader.
* `.facebook` / `.fb` — HD Facebook video downloader.
* `.mega` — Direct file downloads from MEGA cloud storage.
* `.dailymotion` / `.pinterest` — Video and photo downloads.
* `.gitclone` — Download complete GitHub repositories as `.zip` archives.

### 🌐 Search, OSINT & Stalk
* `.image` / `.wallpaper` — High-definition image discovery.
* `.wikipedia` / `.wiki` — Encyclopedic lookups.
* `.weather` — Global weather forecast and atmospheric data.
* `.lyrics` — Song lyrics finder with formatted verses.
* `.githubstalk` / `.github` — GitHub developer profile inspection.
* `.phoneinfo` — Carrier, country, and network format lookup.
* `.ip` — Geolocation, ISP, and ASN lookups.

### 🛠️ Utilities & Productivity
* `.translate` / `.tr <lang> <text>` — Instant translation across 100+ languages.
* `.reminder` / `.alarm` — Timed multi-user reminders.
* `.note` / `.qnote` — Private encrypted quick notes.
* `.qrcode` / `.readqr` — Generate or decode QR codes.
* `.ping` / `.runtime` — Latency check and system uptime monitor.
* `.math` — Mathematical equation solver.
* `.shortlink` / `.microlink` — URL shortener and expander.

---

## 11. Configuration & Deployment Guide

### 11.1 Environment Configuration (`.env`)
```ini
# Bot Identity
BOT_NUMBER=923121492602
OWNER_NUMBER=923121492602
BOT_PREFIX=.
PORT=7860

# Free AI Keys (Cascading Engine)
GEMINI_API_KEY=AIzaSy...
GROQ_API_KEY=gsk_...
OPENROUTER_API_KEY=sk-or-...

# Core API Keys
GIFTED_API_KEY=gifted
GIFTED_API_BASE=https://api.gifted.co.ke
```

### 11.2 Production VPS Deployment (PM2)
```bash
# 1. Clone repository
git clone https://github.com/usernamezain/Nancy-Bot.git
cd Nancy-Bot

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
nano .env

# 4. Start via PM2
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 11.3 Hugging Face Spaces & Docker
Nancy includes a built-in lightweight HTTP health check server listening on `PORT=7860` (`index.js`). This fulfills Hugging Face Spaces container requirements, preventing sleep or termination:
```json
{
  "bot": "Nancy Bot",
  "status": "connected",
  "uptime": "1420s",
  "powered_by": "Mughal Dev"
}
```

---

<div align="center">
  <b>Nancy Bot — Designed & Engineered by Mughal Dev</b><br>
  <i>Multi-User WhatsApp Bot-as-a-Service</i>
</div>
