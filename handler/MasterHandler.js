// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Master Message Handler
//  Handles all messages received on Nancy's main WhatsApp number.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");
const NodeCache = require("node-cache");
const { jidNormalizedUser } = require("@whiskeysockets/baileys");

const config = require("../config");
const settingsPath = path.join(__dirname, "../settings.json");

// Cache to prevent spamming welcome/private messages to users
const greetedUsers = new NodeCache({ stdTTL: 1800 }); // 30 minutes TTL

/**
 * Handle incoming message on Nancy's main bot session
 * @param {import("@whiskeysockets/baileys").WASocket} sock 
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} m 
 */
async function handleMasterMessage(sock, m) {
  if (!m.message) return;

  // De-encapsulate ephemeral messages
  if (m.message.ephemeralMessage) {
    m.message = m.message.ephemeralMessage.message;
  }

  const from = m.key.remoteJid;
  const isGroup = from.endsWith("@g.us");

  // Only handle DMs for now (or ignore group messages to prevent loop/spam)
  if (isGroup) return;

  const sender = from;
  const fromMe = m.key.fromMe;
  const senderNumber = sender.split("@")[0];

  const ownerJid = config.OWNER_NUMBER.includes("@")
    ? config.OWNER_NUMBER
    : `${config.OWNER_NUMBER}@s.whatsapp.net`;

  const isOwner = fromMe || jidNormalizedUser(sender) === jidNormalizedUser(ownerJid);

  // Extract body
  const body =
    m.message.conversation ||
    m.message.extendedTextMessage?.text ||
    m.message.imageMessage?.caption ||
    m.message.videoMessage?.caption ||
    "";

  // Load current runtime settings
  const settings = await fs.readJson(settingsPath).catch(() => ({
    open_mode: false,
    default_expiry_days: 30
  }));

  const prefix = config.PREFIX;
  const isCommand = body.startsWith(prefix);

  // 🔒 Private mode check
  if (!settings.open_mode && !isOwner) {
    // If not owner and bot is private, ignore or send greeting once
    if (!greetedUsers.has(sender)) {
      greetedUsers.set(sender, true);
      const privateMsg = 
        `🤍 *Nancy Bot — Private Service*\n\n` +
        `Hello! Nancy is currently set to *private mode* by the owner.\n` +
        `Only approved users can access this bot.\n\n` +
        `— _Powered by Mughal Dev_`;
      await sock.sendMessage(from, { text: privateMsg }).catch(() => {});
    }
    return;
  }

  // 🔓 Public mode greeting check for new users
  if (settings.open_mode && !isOwner && !isCommand) {
    if (!greetedUsers.has(sender)) {
      greetedUsers.set(sender, true);
      const welcomeMsg = config.WELCOME_MESSAGE || 
        `🤍 *Hey! I'm Nancy.*\n` +
        `This bot is currently public! You can run commands using the prefix *${prefix}*.\n\n` +
        `— _Powered by Mughal Dev_`;
      await sock.sendMessage(from, { text: welcomeMsg }).catch(() => {});
    }
  }

  if (!isCommand) return;

  const args = body.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // Route Commands
  switch (command) {
    // 👑 OWNER COMMANDS
    case "open":
      if (!isOwner) return;
      settings.open_mode = true;
      await fs.writeJson(settingsPath, settings, { spaces: 4 });
      await sock.sendMessage(from, {
        text: `🔓 *Nancy is now PUBLIC.*\nAnyone can message her and use commands.`
      }, { quoted: m });
      break;

    case "close":
      if (!isOwner) return;
      settings.open_mode = false;
      await fs.writeJson(settingsPath, settings, { spaces: 4 });
      await sock.sendMessage(from, {
        text: `🔒 *Nancy is now PRIVATE.*\nOnly the owner can use her. Unregistered users will be blocked.`
      }, { quoted: m });
      break;

    case "stats":
      if (!isOwner) return;
      const statsText = 
        `📊 *Nancy Bot Statistics*\n\n` +
        `• *System Mode:* ${settings.open_mode ? "🔓 Public" : "🔒 Private"}\n` +
        `• *Main Session:* Connected\n` +
        `• *Uptime:* ${formatUptime(process.uptime())}\n` +
        `• *Memory Usage:* ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB\n\n` +
        `— _Powered by Mughal Dev_`;
      await sock.sendMessage(from, { text: statsText }, { quoted: m });
      break;

    // ⚡ PUBLIC COMMANDS (available to owner + everyone in public mode)
    case "ping":
      const start = Date.now();
      const pingMsg = await sock.sendMessage(from, { text: "⚡ Pinging Nancy..." }, { quoted: m });
      const latency = Date.now() - start;
      await sock.sendMessage(from, {
        text: `🚀 *Pong! Nancy Latency:* \`${latency}ms\``
      }, { quoted: pingMsg || m });
      break;

    case "runtime":
      await sock.sendMessage(from, {
        text: `🕒 *Nancy Bot Uptime:* \`${formatUptime(process.uptime())}\``
      }, { quoted: m });
      break;

    default:
      // Unknown command or unhandled command
      break;
  }
}

/**
 * Format seconds to hh:mm:ss
 * @param {number} seconds 
 * @returns {string}
 */
function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

module.exports = {
  handleMasterMessage
};
