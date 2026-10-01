---
title: Nancy Bot Premium
emoji: 🤍
colorFrom: purple
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

<div align="center">

# 🤍 NANCY BOT
### *Next-Generation Multi-User WhatsApp Bot-as-a-Service*

[![Baileys](https://img.shields.io/badge/Baileys-v6.7.x-green.svg?style=for-the-badge&logo=whatsapp)](https://github.com/WhiskeySockets/Baileys)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933.svg?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/SQLite-Sequelize-003B57.svg?style=for-the-badge&logo=sqlite)](https://sequelize.org/)
[![Commands](https://img.shields.io/badge/Commands%20%26%20Aliases-535%2B-blueviolet.svg?style=for-the-badge)](#-full-command-reference)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg?style=for-the-badge)](#)

<p align="center">
  <b>One Host Number • Unlimited Private Sub-Sessions • Multi-Provider AI Fallback • 535+ Commands</b><br>
  <i>Engineered for high-concurrency WhatsApp automation, group management, media processing, and AI workflows.</i>
</p>

</div>

---

## 📑 Table of Contents
- [✨ Key Highlights](#-key-highlights)
- [🧩 How Multi-User Sessions Work](#-how-multi-user-sessions-work)
  - [1. Architecture Overview](#1-architecture-overview)
  - [2. Multi-Session Flow Diagram](#2-multi-session-flow-diagram)
  - [3. Pairing Lifecycle (No QR Required)](#3-pairing-lifecycle-no-qr-required)
  - [4. Session Persistence & Restart Recovery](#4-session-persistence--restart-recovery)
  - [5. Security Sandboxing & Privilege Isolation](#5-security-sandboxing--privilege-isolation)
- [🚀 Quick Start & Installation](#-quick-start--installation)
  - [Local Setup](#local-setup)
  - [Production VPS Deployment (PM2)](#production-vps-deployment-pm2)
- [⚙️ Environment Variables (.env)](#️-environment-variables-env)
- [🤖 Multi-Provider AI Engine](#-multi-provider-ai-engine)
- [👥 Advanced Group Administration Suite](#-advanced-group-administration-suite)
- [📦 Command Categories & Capabilities](#-command-categories--capabilities)
- [📁 Project Directory Structure](#-project-directory-structure)
- [🔌 Adding Custom Plugins](#-adding-custom-plugins)
- [🛡️ Security & Performance Guarantees](#️-security--performance-guarantees)

---

## ✨ Key Highlights

- **Multi-Tenant Bot Architecture**: One host phone number runs Nancy's master session while simultaneously managing isolated child sessions for approved users.
- **Persistent Auth State**: Sessions utilize `@whiskeysockets/baileys` with `useMultiFileAuthState`. When Nancy restarts, all active user sessions resume automatically without needing re-pairing.
- **Intelligent WhatsApp AI Agent**: Built-in conversational agent with automatic tag detection (`@Nancy`) and quoted reply detection in any group or DM.
- **Multi-Provider AI Fallback**: Cascading intelligence engine bridging **Google Gemini 1.5 Flash**, **Groq Llama 3.3 70B**, and **OpenRouter** with zero-config in-chat setup guidance.
- **535 Active Commands & Aliases**: Spanning Group Moderation, AI, Media Converters, Downloader Tools, Search Engines, OS Automation, and Utilities with **0 command collisions**.
- **Per-User Database Isolation**: Each paired sub-session receives its own dedicated SQLite database for custom prefixes, personal notes, reminders, and user settings.
- **Hardware-Accelerated Media Pipeline**: Converts images to PDF (`topdf`), extracts text from pictures (`ocr`), transcribes voice notes to text (`transcribe`), and strips ViewOnce media.

---

## 🧩 How Multi-User Sessions Work

### 1. Architecture Overview
Unlike traditional WhatsApp bots that only serve the number they are logged into, Nancy functions as a **Bot-as-a-Service (BaaS)** platform:

```
                  ┌────────────────────────────────────────┐
                  │         NANCY MASTER INSTANCE          │
                  │       (Host Number: 923124030056)       │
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

### 2. Multi-Session Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as WhatsApp User (923XXXXXXXXX)
    participant Host as Nancy Master Socket
    participant DB as SQLite Master DB
    actor Owner as Bot Owner (Super-Admin)
    participant SM as SessionManager
    participant WA as WhatsApp Web Server

    User->>Host: .register (Requests Bot-as-a-Service access)
    Host->>DB: Stores user with status: "pending"
    Host-->>Owner: Alert: "New registration request from @user"
    Owner->>Host: .approve 923XXXXXXXXX
    Host->>DB: Updates status to "active" & sets 30-day expiry
    User->>Host: .pair
    Host->>SM: initUserSession(phone)
    SM->>WA: sock.requestPairingCode(phone)
    WA-->>SM: Returns 8-digit Code (e.g. ABCD-1234)
    SM-->>User: DMs Pairing Code with step-by-step instructions
    User->>WA: Inputs Code in WhatsApp > Linked Devices
    WA-->>SM: Authenticated & Credentials Saved to sessions/PHONE/
    SM->>DB: Updates pairedPhone & creates databases/PHONE.db
    SM-->>User: "🤍 Your private Nancy session is now ONLINE!"
```

### 3. Pairing Lifecycle (No QR Required)
1. **Request Access**: A user sends `.register` to Nancy's primary host number.
2. **Owner Approval**: The bot owner approves the user via `.approve <PHONE>`.
3. **Pairing Code Generation**: The approved user types `.pair`. Nancy calls Baileys' `requestPairingCode(phone)` behind the scenes.
4. **Instant Push**: The 8-digit alphanumeric code is delivered directly to the user's WhatsApp DM.
5. **Linking**: The user navigates to **WhatsApp Settings > Linked Devices > Link a Device > Link with phone number instead** and enters the code.
6. **Sub-Session Active**: Nancy spawns an isolated Baileys socket (`UserHandler.js`) bound exclusively to that user's session credentials.

### 4. Session Persistence & Restart Recovery
> **Session persistence is sacred.** Users never need to re-pair their devices across host restarts.
- **Session Location**: All auth credentials, encryption keys, and app state are saved on disk at `sessions/<PHONE>/` using `useMultiFileAuthState`.
- **Automatic Recovery**: On host reboot or PM2 process reload, `core/SessionManager.js` reads all approved active users from `databases/master.db` and restores their Baileys sockets concurrently.
- **Exponential Reconnect**: If an individual sub-session disconnects due to carrier network drops, it automatically retries with backoff without affecting other users or the master bot.

### 5. Security Sandboxing & Privilege Isolation
To prevent sub-session users from exploiting the host server:
- **`isBotAdmin` vs `isSessionOwner`**: System-critical plugins (Terminal `.sh`, Code Compiler `.compile`, Environment Secrets `.env`, Database Inspector `.db`, Process Restart `.restart`, Runtime Variables `.vars`) are locked **exclusively to the Bot Super-Admin** (`config.OWNER_NUMBER`).
- **Owner Command Protection**: Sub-session owners cannot approve users, ban others, or modify global bot settings.
- **Prefix Isolation**: Each user can set their own independent command prefix (e.g., `!` or `,` or `/`) via `.prefix` stored in `databases/<PHONE>.db` without affecting Nancy's master prefix (`.`).

---

## 🚀 Quick Start & Installation

### Local Setup

#### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **Git**
- **FFmpeg** (installed and added to system PATH for audio/video processing)
- **Google Chrome** or **Chromium** (for screenshot and Cloudflare challenge bypass)

```bash
# 1. Clone the repository
git clone https://github.com/usernamezain/Nancy-Bot.git
cd Nancy-Bot

# 2. Install dependencies
npm install

# 3. Create environment configuration
cp .env.example .env
# Open .env and fill in your numbers and API keys

# 4. Start Nancy
npm start
```

*On the very first launch, Nancy will display an 8-digit pairing code in your terminal. Enter it in your WhatsApp to connect the primary bot number.*

---

### Production VPS Deployment (PM2)

Nancy includes a tuned [ecosystem.config.js](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/ecosystem.config.js) optimized for Hostinger / Ubuntu VPS deployments:

```bash
# Install PM2 process manager globally
npm install -g pm2

# Start Nancy with PM2 cluster memory management (1500M cap)
pm2 start ecosystem.config.js

# View real-time colorized logs
pm2 logs nancy-bot

# Save configuration for automatic startup on VPS reboot
pm2 save
pm2 startup
```

---

## ⚙️ Environment Variables (.env)

| Variable | Required | Description | Default |
| :--- | :---: | :--- | :--- |
| `BOT_NUMBER` | **Yes** | Primary WhatsApp number for Nancy's master session | `923124030056` |
| `OWNER_NUMBER` | **Yes** | Super-admin WhatsApp number with full system access | `923124030056` |
| `PREFIX` | No | Default global command prefix | `.` |
| `PORT` | No | Health check and Docker port | `7860` |
| `GEMINI_API_KEY` | **Recommended** | Google AI Studio key for free Gemini 1.5 Flash (1,500 req/day) | — |
| `GROQ_API_KEY` | **Recommended** | Groq key for ultra-fast Llama 3.3 70B & Whisper audio (14,400 req/day) | — |
| `OPENROUTER_API_KEY` | No | OpenRouter API key for Claude, GPT-4, and open-source models | — |
| `GIFTED_API_KEY` | No | Legacy GiftedTech API key | — |

---

## 🤖 Multi-Provider AI Engine

Nancy features a unified, self-healing AI client in [`lib/ai.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/ai.js):

```
User Query ──► [1. Gemini 1.5 Flash] ──(failover)──► [2. Groq Llama 3.3] ──(failover)──► [3. OpenRouter] ──(failover)──► [Setup Guide]
```

### Modes of Interaction:
1. **Direct Commands**: `.ai <query>`, `.chat <query>`, `.ask <query>`, `.nancy <query>`, `.gpt4o <query>`, `.gemini <query>`, `.deepseek <query>`, `.claude <query>`.
2. **Mention / Tag Auto-Reply**: Tagging `@Nancy <question>` in any group chat will trigger Nancy to automatically detect the tag, display a typing status (`composing`), process the response, and reply directly quoted.
3. **Quoted Reply Auto-Reply**: Replying to any message sent by Nancy continues the natural conversation thread automatically.

---

## 👥 Advanced Group Administration Suite

Nancy includes a full 7-plugin suite engineered for professional WhatsApp community moderation:

| Feature | Commands | Description |
| :--- | :--- | :--- |
| **Strike & Auto-Kick** | `.warn`, `.unwarn`, `.warnings`, `.resetwarns` | Issues official warnings. Upon reaching **3 strikes**, Nancy automatically removes the offender from the group. |
| **Member Greeter & Farewell** | `.welcome [on/off/set/test/reset]`, `.goodbye [on/off/set/test/reset]` | Listens to Baileys `group-participants.update` and sends customizable greeting/exit cards with `@user`, `{group}`, `{desc}`, `{count}`, and `{date}` placeholders. |
| **Interactive Polls** | `.poll <Q> \| <Opt1> \| <Opt2> [--multi]` | Builds official WhatsApp polls with clickable voting buttons (supports 2 to 12 choices). |
| **Rules Manager** | `.rules`, `.setrules <text>`, `.delrules` | Stores and formats official group rules and guidelines for member lookup. |
| **Leaderboard & Ghost Hunter** | `.active`, `.topmembers`, `.ghostlist`, `.inactives` | `.active` ranks the top 10 chatters by message count. `.ghostlist` identifies members with 0 messages to prune dead numbers. |
| **Anti-Spam & Anti-Flood** | `.antispam on/off/status` | Detects when a member sends 5+ messages within 3 seconds, deletes the flood, and issues rate-throttled warnings. |
| **Anti-Tag Mention Shield** | `.antitag on/off/status` | Restricts mass-tagging (5+ members) exclusively to group admins, deleting offending messages from regular users. |
| **Group Settings** | `.mute`, `.unmute`, `.setname`, `.setdesc`, `.setpp`, `.link`, `.revoke`, `.admins`, `.tagadmin`, `.kick`, `.add`, `.promote`, `.demote`, `.tagall`, `.tag` | Complete administrative command suite for group management. |

---

## 📦 Command Categories & Capabilities

Nancy boasts **535 registered commands and aliases** across dedicated modular folders:

### 👑 Owner & Administration
* `.open` / `.close` — Toggle public vs private closed access mode
* `.users` — List registered users and subscription states
* `.approve <phone>` / `.reject <phone>` — Onboard or decline registration requests
* `.ban <phone>` / `.unban <phone>` — Revoke or restore user access
* `.expiry <phone> <days>` — Extend user session subscription
* `.broadcast <message>` — Send broadcast announcements to all active users
* `.autorun` / `.scheduler` — Schedule automated tasks and recurring commands
* `.mirror` — Live real-time cross-chat message forwarding
* `.chatextract` — Export chat history as JSON with participant statistics
* `.ghostwatch` — Stealth presence tracking and last-seen logging
* `.autoreact` — Automated emoji reactions on specific keywords
* `.setvar`, `.getvar`, `.delvar`, `.listvar` — Dynamic runtime variable management

### 🎨 Media Processing & Conversion
* `.topdf` — Convert photos and documents to PDF files
* `.ocr` — Extract text from images using optical character recognition
* `.transcribe` — Convert WhatsApp audio voice notes to written text
* `.sticker` / `.s` — Create static or animated WhatsApp stickers
* `.togif` — Convert animated stickers and short clips to GIF format
* `.vv` — Anti-ViewOnce: retrieve and unlock single-view media
* `.delete` / `.del` — Delete bot messages instantly

### 📥 Media Downloaders
* `.play` / `.song` / `.spotify` / `.soundcloud` — Music streaming and MP3 audio download
* `.tiktok` / `.tt` — Watermark-free TikTok video downloads
* `.instagram` / `.ig` — Reels, posts, stories, and carousel downloads
* `.facebook` / `.fb` — HD Facebook video downloads
* `.ytmp3` / `.ytmp4` — High-speed YouTube audio and video retrieval
* `.mega` — Direct file downloads from MEGA cloud links
* `.dailymotion` / `.pinterest` — Video and photo downloads from social platforms
* `.gitclone` — Download entire GitHub repositories as `.zip` archives

### 🌐 Search, Stalk & Intelligence
* `.image` / `.wallpaper` — High-definition image and wallpaper search
* `.wikipedia` / `.wiki` — Comprehensive encyclopedic lookups
* `.weather` — Real-time temperature, wind, and forecast reports
* `.lyrics` — Song lyric finder with formatted verses
* `.githubstalk` / `.github` — GitHub user profile and repository inspect
* `.phoneinfo` — Carrier, country, and format lookup for phone numbers
* `.ip` — Geolocation, ISP, and ASN lookups for IP addresses

### 🛠️ Utilities & Productivity
* `.translate` / `.tr <lang> <text>` — Instant translation across 100+ languages
* `.reminder` / `.alarm` — Timed reminders with automated tag notifications
* `.note` / `.qnote` — Save, read, and organize private quick notes
* `.qrcode` / `.readqr` — Generate or scan QR codes
* `.ping` / `.runtime` — Latency check and server uptime monitor
* `.math` — Math evaluation engine
* `.shortlink` / `.microlink` — URL shortener and link expander

---

## 📁 Project Directory Structure

```
Nancy-Bot/
├── index.js                  # Bootloader: connects Nancy master session & restores sub-sessions
├── config.js                 # Static configuration (numbers, prefixes, API keys)
├── settings.json             # Dynamic runtime settings (open_mode, expiry defaults)
├── ecosystem.config.js       # PM2 production process configuration
├── .env                      # Secrets & private API keys (never commit)
│
├── core/
│   ├── SessionManager.js     # Multi-session orchestrator & restore engine
│   ├── PluginLoader.js       # Recursive auto-loader with alias registry
│   └── UserRegistry.js       # Master DB CRUD operations
│
├── handler/
│   ├── MasterHandler.js      # Message processor for Nancy's primary number
│   └── UserHandler.js        # Message processor for user sub-sessions
│
├── lib/
│   ├── ai.js                 # Multi-provider fallback AI engine (Gemini, Groq, OpenRouter)
│   ├── welcomeHelper.js      # Group greeting & farewell event handler
│   ├── messageHelper.js      # SQLite message store & Anti-Delete watcher
│   ├── tracker.js            # Presence and online status tracker
│   ├── autorun.js            # Scheduled automated command engine
│   ├── mirror.js             # Live cross-chat message mirroring
│   ├── chatlog.js            # Chat history exporter & stats engine
│   ├── utils.js              # Media fetcher, Chromium bypass, message normalizer
│   └── db/
│       ├── master.js         # Master SQLite database (Users, Messages)
│       └── userDb.js         # Factory for per-user isolated SQLite databases
│
├── plugins/                  # 535 Modular commands & background monitors
│   ├── admin/                # Anti-delete & system administration
│   ├── ai/                   # Conversational AI & LLM interfaces
│   ├── developer/            # Code execution, regex tools, system diagnostics
│   ├── downloader/           # Social media & video downloaders
│   ├── fun/                  # Games, trivia, entertainment tools
│   ├── group/                # Group management, moderation, welcome, polls, rules
│   ├── media/                # PDF, OCR, transcribe, sticker tools
│   ├── owner/                # Master owner commands, autorun, mirror, vars
│   ├── search/               # Web search, Wikipedia, image discovery
│   ├── stalk/                # OSINT phone, IP, and GitHub lookup tools
│   └── utility/              # Translation, reminders, calculator, QR codes
│
├── sessions/                 # Baileys MultiFileAuthState sessions (DO NOT COMMIT)
│   ├── nancy_main/           # Primary bot session
│   └── 923XXXXXXXXX/         # Isolated user sub-sessions
│
├── databases/                # SQLite persistent storage (DO NOT COMMIT)
│   ├── master.db             # Master database file
│   └── 923XXXXXXXXX.db       # Per-user database files
│
├── data/                     # Flat-file JSON configs (antispam, rules, warnings)
└── templates/
    └── plugin/
        ├── index.js          # Standard template for creating new plugins
        └── README.md         # Plugin developer guidelines
```

---

## 🔌 Adding Custom Plugins

Nancy includes a standardized plugin architecture. New commands are automatically discovered on boot without touching any handler code.

1. Copy [`templates/plugin/index.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/templates/plugin/index.js) to your desired folder:
   ```bash
   cp templates/plugin/index.js plugins/utility/mytool/index.js
   ```

2. Structure your plugin:
   ```javascript
   module.exports = {
     name: "mytool",
     aliases: ["tool", "myalias"],
     category: "utility",
     description: "Does something amazing.",
     usage: ".mytool <input>",
     groupOnly: false,
     ownerOnly: false,

     async execute(sock, m, args, config, db, settings) {
       const from = m.chatId;
       const input = args.join(" ").trim();
       if (!input) return sock.sendMessage(from, { text: "❌ Please provide an argument." }, { quoted: m.raw });

       await sock.sendMessage(from, { text: `✅ Received: ${input}` }, { quoted: m.raw });
     },

     // Optional: runs for EVERY message for background detection
     async monitor(sock, m) {
       // Background hooks (e.g. anti-spam, auto-react, message logging)
     }
   };
   ```

3. Restart Nancy or use `.restart`. The plugin loader will automatically register the command and aliases.

---

## 🛡️ Security & Performance Guarantees

- **No Remote Credential Leaks**: All auth folders (`sessions/`) and database records (`databases/`) are explicitly excluded from version control via `.gitignore`.
- **RCE & Privilege Escalation Prevention**: Paired user sessions are completely restricted from executing root host commands or inspecting server environment secrets.
- **SQLITE_BUSY Lock Avoidance**: SQLite write-locks are mitigated through non-blocking batch inserts and background message pruning timers.
- **WebSocket Keep-Alive**: Multi-session Baileys connections maintain regular keep-alive pings and automated reconnect handlers to guarantee maximum uptime.

---

<div align="center">
  <b>Nancy Bot — Designed & Engineered by Mughal Dev</b><br>
  <i>Built with passion for the WhatsApp automation community.</i>
</div>
