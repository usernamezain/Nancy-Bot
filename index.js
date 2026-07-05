// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Index (Bootloader)
//  Main entry point. Bootstraps Nancy's WhatsApp session and handles lifecycle.
// ─────────────────────────────────────────────────────────────────────────────

require("dotenv").config();

const dns = require("dns");
try {
  dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
} catch (err) {
  console.warn("[DNS] Warning: Failed to set custom DNS servers:", err.message);
}

const http = require("http");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  jidNormalizedUser,
} = require("@whiskeysockets/baileys");

const path = require("path");
const fs = require("fs-extra");
const NodeCache = require("node-cache");

const config = require("./config");
const { filteredLogger } = require("./lib/logger");
const { setupNoiseFilter } = require("./lib/noiseFilter");

// Suppress libsignal noise
setupNoiseFilter();

const { handleMasterMessage } = require("./handler/MasterHandler");
const { initDatabase } = require("./lib/db/master");
const { getMessageTimestamp } = require("./lib/utils");

// ── Hugging Face Health-Check Server ────────────────────────────────────────
// HF Spaces kills containers that don't listen on port 7860.
// This lightweight server keeps the container alive.
const HF_PORT = process.env.PORT || 7860;
let botStatus = "starting";

http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({
    bot: "Nancy Bot",
    status: botStatus,
    uptime: process.uptime().toFixed(0) + "s",
    powered_by: "Mughal Dev"
  }));
}).listen(HF_PORT, "0.0.0.0", () => {
  console.log(`[HF] Health-check server listening on port ${HF_PORT} at 0.0.0.0`);
});

// Message retry cache
const msgRetryCounterCache = new NodeCache();

// Message de-duplication cache (prevents duplicate execution of same message ID)
const processedMsgCache = new NodeCache({ stdTTL: 600 });

let isStarting = false;
let startMessageSent = false;
let reconnectTries = 0;

async function startNancy() {
  if (isStarting) return;
  isStarting = true;

  console.log("\x1b[30m\x1b[47m%s\x1b[0m", ` 🤍 NANCY BOT — v1.0.0 | Powered by ${config.POWERED_BY} `);
  console.log("\x1b[90m%s\x1b[0m", "Initializing WhatsApp socket connection...");

  await initDatabase();

  const { loadAllPlugins } = require("./core/PluginLoader");
  await loadAllPlugins();

  const sessionDir = path.resolve(config.NANCY_SESSION_DIR);
  await fs.ensureDir(sessionDir);

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const { version, isLatest } = await fetchLatestBaileysVersion();
  console.log(`Using Baileys v${version.join(".")} (Latest: ${isLatest})`);

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, filteredLogger),
    },
    logger: filteredLogger,
    browser: Browsers.macOS("Chrome"), // macOS Chrome is optimized for WhatsApp Web pairing code push notifications
    printQRInTerminal: false,
    msgRetryCounterCache,
    markOnlineOnConnect: true, // Set to true to ensure instant message delivery and response speeds
    retryRequestDelayMs: 2000,
    maxMsgRetryCount: 3,
    fireInitQueries: false, // Set to false to reduce startup queries and lag
    shouldSyncHistoryDevices: false, // Prevents loading massive device history databases
    syncFullHistory: false, // Skip full history sync on startup
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
  });

  sock.isMaster = true;


  // Patch sendMessage to prevent quoting and reactions in channels (avoids delays/timeouts)
  const originalSendMessage = sock.sendMessage;
  sock.sendMessage = async (jid, content, options) => {
    if (jid && jid.endsWith("@newsletter")) {
      // Channel messages do not support standard reactions, drop them to prevent timeouts
      if (content && content.react) {
        return { key: { remoteJid: jid, id: "mock_channel_react" } };
      }
      if (options && options.quoted) {
        delete options.quoted;
      }
    }
    return originalSendMessage.call(sock, jid, content, options);
  };

  isStarting = false;

  // ── Handle Pairing Code Flow (Non-Interactive / Docker Safe) ────────────────
  // Skip pairing if creds.json already exists on disk — it means we have a
  // pre-paired session (committed to git for HF deployment).
  const credsFile = path.join(sessionDir, "creds.json");
  const hasExistingSession = require("fs").existsSync(credsFile);

  if (!hasExistingSession || !sock.authState.creds.registered) {
    // Only attempt pairing if no creds file exists at all
    if (hasExistingSession) {
      console.log("\x1b[33m[SESSION]\x1b[0m creds.json found — skipping pairing, waiting for WhatsApp to accept session...");
    } else {
    const cleanedNumber = config.BOT_NUMBER.replace(/[^0-9]/g, "");
    console.log("\x1b[33m%s\x1b[0m", `\n--- Pairing Code Verification | Number: ${cleanedNumber} ---`);

    let pairingRequestSent = false;

    const requestWithRetry = async () => {
      if (pairingRequestSent) return;
      pairingRequestSent = true;
      console.log("\x1b[90m%s\x1b[0m", "Requesting pairing code from WhatsApp servers...");

      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          let code = await sock.requestPairingCode(cleanedNumber);
          code = code?.match(/.{1,4}/g)?.join("-") || code;
          console.log("\n────────────────────────────────────────");
          console.log(`🔑 Nancy Bot Pairing Code: \x1b[1m\x1b[32m${code}\x1b[0m`);
          console.log(`   → Open WhatsApp > Linked Devices > Link a Device > Enter Code`);
          console.log("────────────────────────────────────────\n");
          return;
        } catch (err) {
          console.warn(`[Pairing Attempt ${attempt}/5 Failed]: ${err.message}`);
          if (attempt === 5) {
            console.error("\x1b[31m[ERROR]\x1b[0m Pairing code request failed after 5 attempts.");
            pairingRequestSent = false;
          } else {
            await new Promise(r => setTimeout(r, 3000));
          }
        }
      }
    };

    sock.ev.on("connection.update", async (update) => {
      const { qr } = update;
      if (qr && !pairingRequestSent) {
        await requestWithRetry();
      }
    });

    // Fallback in case QR event is missed/delayed
    setTimeout(async () => {
      if (!pairingRequestSent) {
        console.log("\x1b[90m%s\x1b[0m", "Fallback: Requesting pairing code (QR event not received yet)...");
        await requestWithRetry();
      }
    }, 8000);
    }
  }

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const reason = Object.entries(DisconnectReason).find(([, v]) => v === statusCode)?.[0] || "Unknown";
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut && statusCode !== 401;

      console.log(`\x1b[31m[DISCONNECT]\x1b[0m Reason: ${reason} (code ${statusCode}) | Reconnecting: ${shouldReconnect}`);

      if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
        console.log("\x1b[33m[SESSION CLEAR]\x1b[0m Session expired or logged out. Resetting main session directory...");
        sock.ev.removeAllListeners();
        setTimeout(() => {
          try {
            const fsDirect = require("fs");
            if (fsDirect.existsSync(sessionDir)) {
              fsDirect.rmSync(sessionDir, { recursive: true, force: true });
              console.log("[SESSION CLEAR] Main session directory cleaned successfully.");
            }
          } catch (err) {
            console.error("[SESSION CLEAR ERROR] Synchronous removal failed:", err.message);
          }
          process.exit(1);
        }, 1500);
      }

      if (shouldReconnect) {
        reconnectTries++;
        // Calculate backoff delay with limit
        const delayMs = Math.min(
          config.RECONNECT_BASE_MS * Math.pow(2, reconnectTries - 1),
          config.RECONNECT_MAX_MS
        );
        console.log(`\x1b[90m[RECONNECT]\x1b[0m Retrying connection in ${delayMs / 1000}s (Attempt ${reconnectTries})...`);
        setTimeout(() => startNancy(), delayMs);
      }
    } else if (connection === "open") {
      reconnectTries = 0;
      botStatus = "connected";
      console.log("\x1b[30m\x1b[47m%s\x1b[0m", ` 🤍 NANCY BOT CONNECTED `);
      const userId = jidNormalizedUser(sock.user.id);
      console.log(`Logged in as: ${userId}`);

      // Restore all user sessions in background
      const { restoreAllSessions } = require("./core/SessionManager");
      restoreAllSessions(sock).catch((err) => {
        console.error("[SESSION RESTORE] Failure:", err);
      });

      // Start background expiry checker
      const { startExpiryChecker } = require("./lib/expiryChecker");
      startExpiryChecker(sock);

      if (!startMessageSent) {
        startMessageSent = true;
        (async () => {
          // Wait 3 seconds for session to stabilize before sending first messages
          await new Promise(r => setTimeout(r, 3000));

          const ownerJid = config.OWNER_NUMBER.includes("@") 
            ? config.OWNER_NUMBER 
            : `${config.OWNER_NUMBER}@s.whatsapp.net`;
          const userId = jidNormalizedUser(sock.user.id);

          const startupText = `🤍 *Nancy Bot is Connected!*\n\n` +
                              `• *Status:* Online\n` +
                              `• *Session Name:* nancy_main\n` +
                              `• *Uptime:* Just started\n\n` +
                              `— _Powered by Mughal Dev_`;

          try {
            await sock.sendMessage(ownerJid, { text: startupText });
            console.log("\x1b[32m%s\x1b[0m", "Startup notification sent to owner successfully.");
          } catch (e) {
            console.log("\x1b[33m%s\x1b[0m", `[WARN] Failed to send startup message to owner: ${e.message}`);
          }

          if (userId !== ownerJid) {
            try {
              await sock.sendMessage(userId, { text: startupText });
              console.log("\x1b[32m%s\x1b[0m", "Startup notification sent to actively paired user successfully.");
            } catch (e) {
              console.log("\x1b[33m%s\x1b[0m", `[WARN] Failed to send startup message to paired user: ${e.message}`);
            }
          }
        })().catch((err) => {
          console.error("[STARTUP MSG ERROR] Failed to send startup messages:", err.message);
        });
      }
    }
  });

  sock.ev.on("messages.upsert", async (m) => {
    if (m.type !== "notify") return;
    const { saveIncomingMessage } = require("./lib/messageHelper");

    for (const msg of m.messages) {
      if (!msg.message) continue;
      if (msg.key.remoteJid === "status@broadcast") continue; // Discard WhatsApp status updates

      const msgId = msg.key.id;
      if (processedMsgCache.has(msgId)) {
        continue; // Skip already processed messages
      }
      processedMsgCache.set(msgId, true);

      // Save message to SQLite database for anti-delete/auditing (non-blocking)
      saveIncomingMessage(sock, msg).catch(() => {});

      // Filter out messages older than 10 minutes to prevent replying to old offline messages
      const msgTime = getMessageTimestamp(msg);
      const nowSec = Math.floor(Date.now() / 1000);
      if (msgTime) {
        const age = nowSec - msgTime;
        if (age > 600) {
          continue; // Quietly skip old offline messages
        }
      }
      await handleMasterMessage(sock, msg).catch((err) => {
        console.error("\x1b[31m[ERROR]\x1b[0m Error in master message handler:", err);
      });
    }
  });
}

// ── Global Error Handlers ────────────────────────────────────────────────────
const TRANS_ERRORS = [
  "Connection Closed", "Connection Terminated", "connection closed",
  "MessageCounterError", "Key used already or never filled",
  "connection replaced", "Timed Out", "ECONNRESET", "ENOTFOUND",
  "socket hang up", "No sessions", "prekey bundle", "favor of incoming prekey"
];

function isTransient(err) {
  if (!err) return false;
  const msg = (err.message || err.toString() || "").toLowerCase();
  return TRANS_ERRORS.some(e => msg.includes(e.toLowerCase()));
}

process.on("unhandledRejection", (reason) => {
  if (isTransient(reason)) return;
  console.error("\x1b[31m[ERROR]\x1b[0m Unhandled Rejection:", reason?.message || reason);
});

process.on("uncaughtException", (err) => {
  if (isTransient(err)) return;
  console.error("\x1b[31m[FATAL]\x1b[0m Uncaught Exception:", err.message);
  if (err.stack) console.error(err.stack);
  process.exit(1);
});

startNancy().catch((err) => console.error("Startup Failure:", err));
