# Nancy Bot — STATE

## Current Status
**Phase:** Milestone 1 Core Bot Foundation
**Status:** COMPLETE
**Last Action:** Completed all 8 phases of Milestone 1 and pushed all changes to the remote repository.

## Project Reference
See: `.planning/PROJECT.md`

**Core value:** Sessions must survive restarts without re-pairing
**Current focus:** Ready to add plugins one by one under owner approval.

## Session Log

### 2026-06-21 — Session 1
**User decisions made:**
- Bot name: Nancy
- Bot number: 923124030056
- Owner number: 923124030056 (Same number for now)
- Default mode: CLOSED (private)
- Prefix: `.` (dot)
- Expiry: 30 days default
- Welcome: "..... powered by Mughal Dev"
- Plugins: Ask the user before adding each plugin (completed choice of first 4 utility plugins: ping, help, menu, runtime)

**Agent actions taken:**
- Created full directory structure and templates
- Implemented noise-filtering loggers and DNS overrides
- Built entry connection bootloader with fallback pairing flow
- Developed MasterHandler for owner settings (.open, .close, .stats) and user onboarding (.register)
- Implemented SQLite master registry database and Sequelize user settings
- Created SessionManager for managing multiple concurrent user sessions and restoring active sessions on boot
- Built UserHandler for private sessions and custom prefix support
- Created ExpiryChecker for background subscription expiration monitoring and warning warnings
- Implemented recursive PluginLoader and created first 4 utility plugins (ping, runtime, help, menu)
- Built Hostinger VPS PM2 ecosystem configs and DEPLOY.md guidelines
- Pushed all progress after every step to the GitHub repository using the `e-git` CLI.

## Phases Completed
- [x] Phase 1: Project Skeleton
- [x] Phase 2: Nancy Core Session
- [x] Phase 3: Master Message Handler + Open/Close Mode
- [x] Phase 4: User Registry + Registration System
- [x] Phase 5: Session Manager + Pairing
- [x] Phase 6: Per-User Message Handler + Expiry
- [x] Phase 7: First Plugins (menu, ping, help, runtime)
- [x] Phase 8: Hostinger VPS Deploy
- [x] Phase 9: Open-API Plugins (11 additional tools)

### 2026-07-06 — Session 2
**User decisions & fixes made:**
- Defaulted the `.pair` command to use the sender's phone number if no arguments are provided, allowing registered users to request their pairing code via a simple `.pair` command.
- Resolved a critical bug where session clears could accidentally resolve to and delete the entire `sessions/` directory. Added strict directory validation safety checks before executing recursive folder deletion in `index.js`, `SessionManager.js`, and `MasterHandler.js`.
- Fixed an infinite reconnect/wipe loop where unregistered sub-sessions (whose connections close with connectionLost 408) would constantly try to reconnect, wipe their directories, and disconnect again. Unregistered sub-sessions are now prevented from automatically reconnecting.
- Verified bot compilation, plugin loading, and initial pairing flow.

### 2026-09-30 — Session 3
**User decisions & security/architectural enhancements:**
- **Fixed Baileys Session Credential Leak (`.gitignore`)**: Removed un-ignore negation rules for `sessions/` so WhatsApp private encryption keys and auth creds are never committed or pushed to remote git.
- **Fixed Sub-Session Disconnect Crash (`core/SessionManager.js`)**: Fixed `ReferenceError: reason is not defined` in `connection.update` disconnect event listener. Added automated cleanup of SQLite database connections (`closeUserDb`) on session termination to prevent orphaned file locks.
- **Fixed Sub-Session Privilege Escalation & Host RCE (`handler/UserHandler.js`)**:
  - Strictly separated `isBotAdmin` (Nancy Bot owner `config.OWNER_NUMBER`) from `isSessionOwner` (the paired sub-session phone).
  - Restricted dangerous root system plugins (`.sh`, `.compile`/`.eval`, `.env`, `.db`, `.restart`, `.vars`) exclusively to `isBotAdmin`, preventing paired WhatsApp users from executing arbitrary commands or extracting server secrets.
  - Enforced `isBotAdmin` checks on forwarded owner management commands (`.approve`, `.ban`, `.reject`, etc.).
  - Guarded `.prefix` command so only authorized session users or bot admin can mutate command prefixes.
- **Anti-Delete & Anti-Link Hardening**:
  - Secured `plugins/admin/antidelete/index.js` preventing regular users from toggling master anti-delete settings.
  - Normalized WhatsApp JIDs in `lib/antilinkHelper.js` with `jidNormalizedUser` so group link enforcement functions across multi-device and LID formats.
- **Zero Command & Alias Collisions (Verified 472 commands/aliases across all plugins)**:
  - Disambiguated duplicate aliases between notes, stackoverflow, compile, gitclone, pixelster, lyrics, spotify, and group management.
- **SQLite Database Hot-Path Optimization (`lib/messageHelper.js`)**:
  - Eliminated per-message `Message.destroy(...)` delete queries on incoming messages, resolving `SQLITE_BUSY` database lock contention under multi-session load. Replaced with a periodic hourly cleanup timer (`startMessagePurgeTimer()`).
- **Debounced Asynchronous Presence Tracker (`lib/tracker.js`)**:
  - Replaced blocking synchronous `fs.writeJsonSync` in message handlers with in-memory caching and debounced disk writes.
- **Cross-Platform Chromium Compatibility (`lib/utils.js`, `lib/makki.js`)**:
  - Added full Linux VPS (`/usr/bin/google-chrome`, `/usr/bin/chromium`, `/snap/bin/chromium`) and macOS Chrome paths for headless scraping and HCDN challenge solvers.
- **Dynamic Session-Aware Menu & Help (`plugins/utility/menu/index.js`, `plugins/utility/help/index.js`)**:
  - Dynamic prefix resolution reflecting custom user prefixes (`msg.prefix || config.PREFIX`).
  - Filtered out owner/admin commands from the menu and help lookups for non-admin callers.
- **Memory Cap Adjustment (`ecosystem.config.js`)**:
  - Raised PM2 `max_memory_restart` from 500M to 1500M to sustain concurrent multi-session Baileys sockets without restart loops.

**Next focus:**
- Live multi-user testing and monitoring server resource consumption under active traffic.

### 2026-09-30 — Session 4
**User decisions & new plugin additions:**
- Approved adding the recommended automation, productivity, and media plugins.
- **Implemented 8 New Core Plugins & Supporting Libraries**:
  1. `plugins/owner/autorun/index.js` & `lib/autorun.js`: Command scheduler supporting intervals, sequences, and `--repeat`.
  2. `plugins/owner/mirror/index.js` & `lib/mirror.js`: Real-time cross-chat message mirroring and forwarding via background `monitor` hook.
  3. `plugins/utility/reminder/index.js`: Multi-user timed reminders and alarms with tag notifications.
  4. `plugins/utility/translate/index.js`: Instant multi-language translation for 100+ languages via Google Translate API (`.tr <lang> <text>` or replying to messages).
  5. `plugins/media/topdf/index.js`: Image-to-PDF conversion utilizing existing `pdfkit` and `sharp` dependencies.
  6. `plugins/utility/ocr/index.js`: Optical character recognition to extract text from images, documents, and photos.
  7. `plugins/media/transcribe/index.js`: Speech-to-text audio/voice note transcription with Groq Whisper Large v3, Gemini 1.5, and OpenRouter integration.
  8. `plugins/owner/chatextract/index.js` & `lib/chatlog.js`: Chat history extraction as JSON documents with participant activity statistics.
### 2026-09-30 — Session 5
**API Key Audit & Conversational AI Agent Auto-Reply System:**
- **GiftedTech API Health Audit**:
  - Live probe test showed `api.giftedtech.co.ke`, `giftedtech.co.ke`, `giftedtech.my.id`, and `api.giftedtechnexus.co.ke` are permanently down (`ENOTFOUND` DNS failure).
  - `api.giftedtech.com` returns a generic HTML webpage rather than a REST endpoint.
  - Previous AI commands calling GiftedTech failed due to this external outage.
- **Unified Multi-Provider AI Engine (`lib/ai.js`)**:
  - Built a cascading multi-provider client supporting:
    1. Google Gemini 1.5 Flash (`GEMINI_API_KEY`) — 1,500 free requests/day
    2. Groq Llama 3.3 70B (`GROQ_API_KEY`) — 14,400 free requests/day
    3. OpenRouter (`OPENROUTER_API_KEY`)
    4. GiftedTech fallback
    5. Clean in-chat setup card with direct links if no working key is configured (prevents crashes).
- **Conversational WhatsApp AI Agent (`plugins/ai/index.js`)**:
  - Upgraded `.ai` (with aliases `.chat`, `.ask`, `.nancy`, `.bot`, `.chatgpt`, `.gpt`).
  - Added background `monitor(sock, m)` hook for WhatsApp chats:
    - Automatically detects when Nancy is tagged/mentioned (`@botNumber`) in any WhatsApp group or DM.
    - Automatically detects when a user replies/quotes a message sent by Nancy.
    - Strips the `@bot` tag, triggers `sendPresenceUpdate("composing")`, queries `askAI()`, reacts with 🤖, and replies directly.
  - Updated `MasterHandler.js` and `UserHandler.js` to ensure bot mentions/quotes bypass closed private mode so Nancy always responds when addressed directly.
- **Validation**:
  - Verified 100% of codebase syntax with `node -c`.
  - Confirmed 500 commands/aliases registered across all plugins with zero collisions.

### 2026-10-01 — Session 6
**Advanced WhatsApp Group Administration Suite (7 Plugins):**
- **Approved Plugins Added**:
  1. `plugins/group/warn/index.js`: Group Strike & Auto-Kick System (`.warn`, `.unwarn`, `.warnings`, `.resetwarns`). Automatic kick upon 3 strikes if bot has admin rights.
  2. `plugins/group/welcome/index.js` & `lib/welcomeHelper.js`: Automated Member Greeter & Farewell System (`.welcome [on|off|set|test|reset]`, `.goodbye [on|off|set|test|reset]`). Hooked into `group-participants.update` across main session and all sub-sessions.
  3. `plugins/group/poll/index.js`: Official interactive WhatsApp poll builder (`.poll`, `.vote`, `.createpoll`) utilizing Baileys `pollCreationMessageV3` with optional `--multi` flag support.
  4. `plugins/group/rules/index.js`: Official Group Rules Manager (`.rules`, `.setrules`, `.delrules`).
  5. `plugins/group/activity/index.js`: Group activity leaderboard & ghost member detection (`.active`, `.topmembers`, `.leaderboard`, `.ghostlist`, `.inactives`).
  6. `plugins/group/antispam/index.js`: Real-time group flood and raid protection (`.antispam [on|off|status]`). Automatically deletes spam messages and throttles flooders via background `monitor()`.
  7. `plugins/group/antitag/index.js`: Mass-mention protection (`.antitag [on|off|status]`). Restricts tagging 5+ members to group admins only.
- **Alias Disambiguation**:
  - Disambiguated `pollinations` alias in `plugins/ai/index.js` to `["polli", "pollin"]`, freeing `.poll` for native WhatsApp group polls.
- **Validation**:
  - All new plugins verified with `node -c` (0 syntax errors).
  - Total registered commands/aliases increased from **500 to 535** with **0 collisions**.

### 2026-10-02 — Session 8
**Non-Interactive Boot Fix & Resilient Pairing Runner:**
- **Non-Interactive Fallback (`index.js`)**:
  - Enhanced `askPhoneNumber` with `!process.stdin.isTTY` check and a 10s timeout fallback to `config.BOT_NUMBER` (`923121492602`), preventing deadlocks when starting via background daemons, PM2, or automated process managers.
- **Unlinked Session Auto-Retry & Recovery (`index.js`)**:
  - Moved session validation before `useMultiFileAuthState` and automated cleaning of stale un-paired keys to prevent WhatsApp 401 handshake rejections.
  - Added auto-restart loop if an un-paired session times out (408/401), automatically regenerating a fresh pairing code without killing the background process.
- **Bot Launch**:
  - Started Nancy Bot daemon (`node index.js`).
  - Synced SQLite master database and verified all 535 commands/aliases across all plugin categories.
  - Successfully connected to WhatsApp servers and generated live pairing code for `923121492602`.

### 2026-10-02 — Session 9
**Gifted API Migration, Play Downloader Overhaul, & Universal Group Admin Resolution:**
- **Gifted API Domain Shift (`https://api.gifted.co.ke`)**:
  - Migrated from obsolete `api.giftedtech.co.ke` to active `https://api.gifted.co.ke`.
  - Added `GIFTED_API_BASE` configuration in `config.js` and `.env`.
  - Updated all dependent plugins and libraries:
    - `lib/ai.js` with cascading fallback across active endpoints (`letmegpt`, `ai`, `gpt4o`, `custom`).
    - `plugins/ai/index.js` (11 AI tools: `customai`, `transcript`, `deepimg`, `muslimai`, `magicstudio`, `fluximg`, `txt2img`, `overchat`, `venice`, `unlimitedai`, `pollinations`).
    - `plugins/downloader/dailymotion/index.js`.
    - `plugins/search/image/index.js`, `plugins/search/wallpaper/index.js`, `plugins/search/wattpad/index.js`.
    - `index.js` DNS pre-warm cache updated to `api.gifted.co.ke`.
- **YouTube Play Downloader Overhaul (`plugins/downloader/play/index.js`)**:
  - Replaced hanging `btch.yts` and blocked `ytdl-core` with high-speed Gifted API endpoints (`yts` + `savetubemp3`).
  - Added multi-tiered download fallback (`savetubemp3` -> `ytmp3` -> `yta` -> `btch.youtube` -> `ytdl-core`).
  - Added smart MP3 header validation (bypassing redundant ffmpeg processing when buffer is already standard MPEG/ID3 audio) and graceful error recovery.
  - Verified live audio downloading delivering 3.4MB MP3s in under 8 seconds.
- **Universal WhatsApp Bot & User Admin Resolution (`lib/groupHelper.js`)**:
  - **Identified Root Cause**: In modern WhatsApp multi-device and privacy updates, participants in `groupMetadata.participants` are often indexed using WhatsApp LIDs (`...@lid`) rather than standard phone JIDs (`...@s.whatsapp.net`). Comparing `jidNormalizedUser(sock.user.id)` strictly against `p.id` failed silently, causing `isBotAdmin` to evaluate to `false` even when Nancy was an active group admin.
  - Created centralized `lib/groupHelper.js` with multi-identity resolution:
    - Resolves bot identities across phone JIDs, device indices (`:1`), LIDs, and raw phone numbers.
    - Accurately matches participants using both normalized JIDs and decoded usernames (`jidDecode`).
    - Returns proper participant group JIDs for group kick/remove actions (`groupParticipantsUpdate`).
  - Updated group administration enforcement in:
    - `lib/antilinkHelper.js`: Fixed bot admin check allowing automatic deletion of unauthorized links and automatic kicks on 3 strikes.
    - `plugins/group/warn/index.js`: Fixed auto-kick trigger upon 3 strikes when bot is admin.
    - `plugins/group/management/index.js`: Upgraded `.kick`, `.add`, `.promote`, `.demote`, `.tagall`, and `.tag` commands.
    - `plugins/group/extra.js`, `plugins/group/antispam/index.js`, `plugins/group/antitag/index.js`, `plugins/group/welcome/index.js`, `plugins/group/rules/index.js`, and `plugins/media/delete/index.js`.
- **Validation**:
  - Verified 100% syntax compliance across all project files (`node -c`).
  - Verified PluginLoader successfully registers all 535 active commands/aliases with 0 collisions.
### 2026-10-02 — Session 10
**Promotional Anti-Link Filtering (WhatsApp Groups/Channels & Telegram Exclusivity):**
- **Refined Anti-Link Detection Scope (`lib/antilinkHelper.js`)**:
  - Replaced generic URL regex (`/https?:\/\/[^\s]+/i`) with targeted regex filters matching only promotional links:
    - WhatsApp Group invites (`chat.whatsapp.com/...`)
    - WhatsApp Channels (`whatsapp.com/channel/...` and `wa.me/channel/...`)
    - Telegram Groups & Channels (`t.me/...`, `telegram.me/...`, `telegram.dog/...`)
  - Whitelisted non-promotional and educational links (e.g., YouTube, GitHub, Instagram, TikTok, Twitter, general blog & documentation URLs) so regular link sharing is never blocked or penalized.
  - Enhanced admin alert and warning notifications to distinguish the specific promotional link type (WhatsApp Group, WhatsApp Channel, Telegram).
  - Maintained complete group administration protection: group admin/owner bypass, admin notification with tag mentions, warning strike increments (1-3), and automatic participant removal upon 3 strikes.
- **Updated Plugin Documentation & UX (`plugins/group/antilink.js`)**:
  - Updated command description, status report, and enable messages to explicitly specify that only WhatsApp and Telegram promotional links are monitored, while general web links remain allowed.
- **Validation**:
  - Verified 100% syntax compliance across modified files with `node -c`.
  - Executed automated unit tests (`scratch/test-antilink-filter.js`) verifying:
    - YouTube and GitHub links are ignored (allowed through).
    - Group admins can post promotional links without triggering warnings.
    - Non-admin users posting WhatsApp group links receive strike 1 and have message deleted.
    - Subsequent channel links trigger strike 2.
    - Third promotional link (Telegram) triggers strike 3 and auto-kicks user.

### 2026-10-02 — Session 11
**YouTube MP4, MP3, & Audio Resolution Overhaul:**
- **Resolved "Failed to find any playable formats" Root Cause**:
  - Outdated `@distube/ytdl-core` failed to resolve YouTube decipher/formats due to recent YouTube player and anti-bot verification updates.
  - Overhauled YouTube resolution across `plugins/downloader/youtube/index.js`, `plugins/downloader/spotify/index.js`, `plugins/downloader/alld/index.js`, and `plugins/downloader/play/index.js`.
- **Integrated High-Speed Gifted Savetube Engine**:
  - Video (`ytmp4`, `mp4`, `ytv`): Primary resolution via Gifted `savetubemp4` API with fallback to `btch-downloader`, Gifted `ytv`/`ytmp4`, and try-catch wrapped `ytdl-core`.
  - Audio (`ytmp3`, `mp3`, `play`, `song`): Primary resolution via Gifted `savetubemp3` API with fallback to Gifted `ytmp3`, `yta`, `btch-downloader`, and try-catch wrapped `ytdl-core`.
  - Added smart input resolution: commands accept both direct YouTube URLs and natural language song/video search terms.
  - Registered `.mp3` and `.mp4` as official aliases, expanding active bot commands from 535 to 537.
- **Validation**:
  - Verified 100% syntax compliance across all affected plugins with `node -c`.
  - Ran live automated execution test (`scratch/test-yt-dl.js`) verifying:
    - `ytmp3` downloaded 3.4MB MP3 track in 4.2s.
    - `ytmp4` downloaded 9.17MB MP4 video in 8.1s.
    - Aliases `mp3` and `mp4` successfully registered with zero command collisions.

### 2026-10-02 — Session 12
**Technical AI Specialization, Anti-Jailbreak Guardrails & Vibe-Coding Prompt Generator (.prompt):**
- **Hard Technical & Programming Mandate (`lib/ai.js`)**:
  - Configured Nancy's core system prompt to strictly restrict responses to computer programming, software engineering, algorithms, technical architectures, DevOps, web & mobile development, databases, APIs, code debugging, and website/technical stack methodologies.
  - Implemented automatic polite rejection for non-technical topics (cooking, romance, gossip, politics, general trivia).
- **Hard Anti-Jailbreak & Prompt Injection Guardrails (`lib/ai.js`)**:
  - Implemented two-tier defense-in-depth security:
    1. Pre-flight code filter (`checkJailbreak`) checking for `ignore previous instructions`, `DAN mode`, `developer mode`, `bypass safety/policy`, `hidden system prompt leaks`, and roleplay overrides.
    2. Embedded unbreachable system directives preventing character escape, prompt disclosure, or persona override.
- **Vibe-Coding RCTE Prompt Generator (`.prompt` in `plugins/ai/index.js`)**:
  - Added dedicated `.prompt` command (with aliases `prompts`, `genprompt`, `vibeprompt`).
  - Generates production-ready prompts structured using the **Role, Context, Task, Example/Constraints** (RCTE) framework, complete with actionable vibe-coding execution tips for Cursor, Windsurf, Claude, and Copilot.
- **Validation**:
  - Verified 100% syntax compliance across `lib/ai.js` and `plugins/ai/index.js` with `node -c`.
  - Ran comprehensive automated test suite (`scratch/test-ai-guardrails-and-prompt.js`) verifying:
    - All 6 jailbreak & injection attacks blocked at pre-flight filter.
    - Technical programming queries executed and properly formatted with code blocks.
    - `.prompt` command generated structured RCTE prompt.
    - Total active bot commands/aliases expanded from 537 to 541 with zero collisions.

### 2026-10-02 — Session 13
**Multi-Device Message Retry & Decryption Resolution ("Waiting for this message. This may take a while"):**
- **Identified Root Cause**:
  - In WhatsApp's multi-device architecture (Signal Protocol Double Ratchet + Sender Key distribution), when messages are sent between linked devices (Mobile Phone [device 0], Laptop WhatsApp Web [device 1], Baileys Companion Bot [device 2]) or when ratchet keys desync, WhatsApp sends `<receipt type="retry">` stanzas requesting the original message re-encrypted for the receiving device.
  - Because `makeWASocket` was missing the `getMessage` option in both `index.js` and `core/SessionManager.js`, Baileys dropped every retry request with `undefined`. Consequently, WhatsApp on mobile never received the re-encrypted message or keys and was left permanently displaying *"Waiting for this message. This may take a while."*
- **Implemented Two-Tier Message Store (`lib/messageStore.js`)**:
  - **L1 In-Memory Cache**: High-speed `NodeCache` with 24-hour TTL storing raw `proto.IMessage` objects indexed by message ID, remote JID, and participant JID for O(1) synchronous lookup.
  - **L2 SQLite Durable Store**: Augmented `Message` model in `lib/db/master.js` with `rawMessage` (JSON) and `fromMe` fields with safe column migrations in `initDatabase()`. Allows Baileys to fulfill retry requests even across bot restarts.
  - **Baileys `getMessage` Callback**: Resolves `proto.Message.fromObject(...)` from L1 cache or L2 database fallback.
  - **Shared Retry & Device Caches**: Exported `msgRetryCounterCache` (1h TTL) and `userDevicesCache` (5min TTL) preventing retry storms and caching linked device identities.
- **Connected Store into Nancy Core (`index.js` & `core/SessionManager.js`)**:
  - Hooked `getMessage`, `msgRetryCounterCache`, `userDevicesCache`, `maxMsgRetryCount: 5`, and `retryRequestDelayMs: 2000` into both `index.js` and `core/SessionManager.js`.
  - Patched `sock.sendMessage` across main session and sub-sessions to cache outgoing messages into L1 memory and L2 database.
  - Hooked `messages.upsert` to cache all incoming messages immediately for multi-device retry resolution.
  - Removed obsolete `shouldSyncHistoryDevices: false` property.
- **Verification**:
  - Syntax checked all modified files with `node -c` (0 errors).
  - Executed comprehensive end-to-end integration test verifying L1 cache retrieval, SQLite persistence, L1 cache flush recovery, outgoing message caching, and Baileys protobuf serialization roundtrip.

**Next focus:**
- Monitor multi-device sync performance across active phone, laptop, and bot sessions.

