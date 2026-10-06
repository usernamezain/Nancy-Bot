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
[![Commands](https://img.shields.io/badge/Commands%20%26%20Aliases-541%2B-blueviolet.svg?style=for-the-badge)](#-full-command-reference)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg?style=for-the-badge)](#)

<p align="center">
  <b>One Host Number • Unlimited Private Sub-Sessions • Multi-Provider AI Fallback • 541+ Commands</b><br>
  <i>Engineered for high-concurrency WhatsApp automation, group management, media processing, and AI workflows.</i><br>
  <b>📖 Comprehensive Architectural Guide: <a href="context.md">context.md</a></b>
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
- [🔐 Multi-Device Decryption Engine](#-multi-device-decryption-engine)
- [🚀 Quick Start & Installation](#-quick-start--installation)
  - [Local Setup](#local-setup)
  - [Production VPS Deployment (PM2)](#production-vps-deployment-pm2)
- [⚙️ Environment Variables (.env)](#️-environment-variables-env)
- [🤖 Multi-Provider AI Engine & Vibe Coding](#-multi-provider-ai-engine--vibe-coding)
- [👥 Advanced Group Administration Suite](#-advanced-group-administration-suite)
- [📦 Command Categories & Capabilities](#-command-categories--capabilities)
- [📁 Project Directory Structure](#-project-directory-structure)
- [🔌 Adding Custom Plugins](#-adding-custom-plugins)
- [🛡️ Security & Performance Guarantees](#️-security--performance-guarantees)

---

## ✨ Key Highlights

- **Multi-Tenant Bot Architecture**: One host phone number runs Nancy's master session while simultaneously managing isolated child sessions for approved users.
- **Persistent Auth State**: Sessions utilize `@whiskeysockets/baileys` with `useMultiFileAuthState`. When Nancy restarts, all active user sessions resume automatically without needing re-pairing.
- **Multi-Device Decryption Engine (`lib/messageStore.js`)**: Permanent two-tier L1 memory cache + L2 SQLite persistence resolving Signal Protocol retry receipts (`<receipt type="retry">`), eliminating *"Waiting for this message. This may take a while"* across concurrent phone, laptop, and bot logins.
- **Technical AI & Vibe-Coding Prompt Generator (`.prompt`)**: Hard-coded software engineering specialization, two-tier anti-jailbreak pre-flight filters, and structured Role-Context-Task-Example (RCTE) prompt generation for Cursor, Windsurf, and Claude.
- **Multi-Provider AI Fallback**: Cascading intelligence engine bridging **Google Gemini 1.5 Flash**, **Groq Llama 3.3 70B**, and **OpenRouter** with zero-config in-chat setup guidance.
- **Promotional Anti-Link Shield**: Targeted filtering blocking WhatsApp group invites, WhatsApp channels, and Telegram links with a 3-strike auto-kick system, while whitelisting educational links (YouTube/GitHub).
- **High-Speed Savetube Media Engine**: Instant YouTube audio streaming (`.play`) and direct MP3/MP4 downloads (`.ytmp3`, `.ytmp4`, `.mp3`, `.mp4`) via active Gifted API infrastructure.
- **541 Active Commands & Aliases**: Spanning Group Moderation, AI, Media Converters, Downloader Tools, Search Engines, OS Automation, and Utilities with **0 command collisions**.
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

## 🔐 Multi-Device Decryption Engine

When using Nancy concurrently with WhatsApp on your **Mobile Phone** and **WhatsApp Web on Laptop**, messages can display:
> *"Waiting for this message. This may take a while."*

This occurs when a device misses an end-to-end Signal Protocol cryptographic ratchet key. The phone transmits a `<receipt type="retry">` stanza asking the bot to re-encrypt the missing message.

Nancy includes a built-in **Two-Tier Decryption Resolver (`lib/messageStore.js`)**:
1. **L1 In-Memory Cache**: 10,000 raw `proto.IMessage` objects kept in RAM with a 24-hour TTL for instantaneous $O(1)$ retry answers.
2. **L2 SQLite Durable Backup**: All incoming and outgoing messages are persisted with full serialized JSON payloads in `databases/master.db` (`rawMessage`), surviving process reboots.
3. **Automatic Re-Encryption**: Whenever your phone or laptop asks for a retry, Nancy's `getMessage` callback re-encrypts the exact message and transmits it to your phone, restoring instant message visibility.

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

## 🤖 Multi-Provider AI Engine & Vibe Coding

Nancy features a unified, self-healing AI client in [`lib/ai.js`](file:///C:/Users/SHABBIR%20TRADERS/Desktop/Bot/Nancy-Bot/lib/ai.js) focused strictly on **software engineering, coding architectures, and technical workflows**:

```
User Query ──► [1. Gemini 1.5 Flash] ──(failover)──► [2. Groq Llama 3.3] ──(failover)──► [3. OpenRouter] ──(failover)──► [Setup Guide]
```

### Modes of Interaction:
1. **Vibe-Coding Prompt Generator**: `.prompt <task>` (aliases: `prompts`, `genprompt`, `vibeprompt`) generates production-grade **Role, Context, Task, Example/Constraints (RCTE)** prompts optimized for Cursor, Windsurf, Claude Code, and Copilot.
2. **Direct Commands**: `.ai <query>`, `.chat <query>`, `.ask <query>`, `.nancy <query>`, `.gpt4o <query>`, `.gemini <query>`, `.deepseek <query>`, `.claude <query>`.
3. **Mention / Tag Auto-Reply**: Tagging `@Nancy <question>` in any group chat triggers Nancy to detect the tag, show composing status, and reply directly.
4. **Quoted Reply Auto-Reply**: Replying to any message sent by Nancy continues the natural technical conversation thread automatically.
5. **Anti-Jailbreak Defense**: Pre-flight security filters block DAN modes, prompt leaks, and persona overrides.

---

## 👥 Advanced Group Administration Suite

Nancy includes a full suite engineered for professional WhatsApp community moderation:

| Feature | Commands | Description |
| :--- | :--- | :--- |
| **Promotional Anti-Link Shield** | `.antilink [on/off/status]` | Blocks WhatsApp group invites, WhatsApp channels, and Telegram links. Issues warnings with **auto-kick on 3 strikes**. Educational links (YouTube/GitHub) are whitelisted! |
| **Strike & Auto-Kick** | `.warn`, `.unwarn`, `.warnings`, `.resetwarns` | Issues official warnings. Upon reaching **3 strikes**, Nancy automatically removes the offender from the group. |
| **Member Greeter & Farewell** | `.welcome [on/off/set/test/reset]`, `.goodbye [on/off/set/test/reset]` | Listens to Baileys `group-participants.update` and sends customizable greeting/exit cards with `@user`, `{group}`, `{desc}`, `{count}`, and `{date}` placeholders. |
| **Interactive Polls** | `.poll <Q> \| <Opt1> \| <Opt2> [--multi]` | Builds official WhatsApp polls with clickable voting buttons (supports 2 to 12 choices). |
| **Rules Manager** | `.rules`, `.setrules <text>`, `.delrules` | Stores and formats official group rules and guidelines for member lookup. |
| **Leaderboard & Ghost Hunter** | `.active`, `.topmembers`, `.ghostlist`, `.inactives` | `.active` ranks the top 10 chatters by message count. `.ghostlist` identifies members with 0 messages to prune dead numbers. |
| **Anti-Spam & Anti-Flood** | `.antispam on/off/status` | Detects when a member sends 5+ messages within 3 seconds, deletes the flood, and issues rate-throttled warnings. |
| **Anti-Tag Mention Shield** | `.antitag on/off/status` | Restricts mass-tagging (5+ members) exclusively to group admins, deleting offending messages from regular users. |
| **Group Settings** | `.mute`, `.unmute`, `.setname`, `.setdesc`, `.setpp`, `.link`, `.revoke`, `.admins`, `.tagadmin`, `.kick`, `.add`, `.promote`, `.demote`, `.tagall`, `.tag` | Complete administrative command suite with WhatsApp LID/JID resolution. |

---

## 📦 Command Categories & Capabilities

Nancy boasts **541 registered commands and aliases** across dedicated modular folders:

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

### 🤖 Artificial Intelligence & Vibe Coding
* `.prompt` (aliases: `prompts`, `genprompt`, `vibeprompt`) — Generate structured RCTE vibe-coding prompts
* `.ai` (aliases: `chat`, `ask`, `nancy`, `gpt`, `chatgpt`) — Full-stack programming and technical AI assistant
* `.gemini` / `.groq` / `.gpt4o` / `.claude` / `.deepseek` — Query specific high-performance LLMs directly
* `.customai`, `.overchat`, `.venice`, `.unlimitedai` — Additional specialized intelligence tools
* `.fluximg`, `.deepimg`, `.magicstudio`, `.txt2img` — High-definition AI image synthesis

### 🎨 Media Processing & Conversion
* `.topdf` — Convert photos and documents to PDF files
* `.ocr` — Extract text from images using optical character recognition
* `.transcribe` — Convert WhatsApp audio voice notes to written text
* `.sticker` / `.s` — Create static or animated WhatsApp stickers
* `.togif` — Convert animated stickers and short clips to GIF format
* `.vv` — Anti-ViewOnce: retrieve and unlock single-view media
* `.delete` / `.del` — Delete bot messages instantly

### 📥 Media Downloaders
* `.play` / `.song` / `.spotify` / `.soundcloud` — Music streaming and instant 320kbps MP3 audio downloads
* `.ytmp3` / `.mp3` — High-speed YouTube audio extraction via Savetube
* `.ytmp4` / `.mp4` / `.ytv` — High-definition YouTube video downloads via Savetube
* `.tiktok` / `.tt` — Watermark-free TikTok video downloads
* `.instagram` / `.ig` — Reels, posts, stories, and carousel downloads
* `.facebook` / `.fb` — HD Facebook video downloads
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
├── context.md                # Complete Architectural Guide, History & Component Blueprint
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
│   ├── ai.js                 # Multi-provider technical AI engine (Gemini, Groq, OpenRouter)
│   ├── messageStore.js       # Two-tier L1/L2 multi-device retry decryption resolver
│   ├── messageHelper.js      # SQLite message store & Anti-Delete watcher
│   ├── groupHelper.js        # Universal WhatsApp LID/JID group admin resolver
│   ├── antilinkHelper.js     # Targeted promotional link detector (WhatsApp/Telegram)
│   ├── welcomeHelper.js      # Group greeting & farewell event handler
│   ├── tracker.js            # Presence and online status tracker
│   ├── autorun.js            # Scheduled automated command engine
│   ├── mirror.js             # Live cross-chat message mirroring
│   ├── chatlog.js            # Chat history exporter & stats engine
│   ├── utils.js              # Media fetcher, Chromium bypass, message normalizer
│   └── db/
│       ├── master.js         # Master SQLite database (Users, Messages)
│       └── userDb.js         # Factory for per-user isolated SQLite databases
│
├── plugins/                  # 541+ Modular commands & background monitors
│   ├── admin/                # Anti-delete & system administration
│   ├── ai/                   # Conversational AI & RCTE prompt generator
│   ├── developer/            # Code execution, regex tools, system diagnostics
│   ├── downloader/           # Social media & video downloaders (YouTube, Play, TT, IG)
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
