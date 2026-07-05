// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — User Message Handler
//  Handles all messages received on each user's paired personal session.
// ─────────────────────────────────────────────────────────────────────────────

const { jidNormalizedUser } = require("@whiskeysockets/baileys");
const path = require("path");

const config = require("../config");
const { getUserDb } = require("../lib/db/userDb");
const { User } = require("../lib/db/master");
const { plugins } = require("../core/PluginLoader");
const { normalizeMessage, getMsgDescription } = require("../lib/utils");

/**
 * Handle incoming message on a user's private session
 * @param {import("@whiskeysockets/baileys").WASocket} sock User's socket instance
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} m 
 * @param {string} userPhone User's phone number
 */
async function handleUserMessage(sock, m, userPhone) {
  if (!m.message) return;

  // De-encapsulate ephemeral messages
  if (m.message.ephemeralMessage) {
    m.message = m.message.ephemeralMessage.message;
  }

  const from = m.key.remoteJid;
  const isGroup = from.endsWith("@g.us");
  const isNewsletter = from.endsWith("@newsletter");

  // Prevent duplicate execution: Skip processing in user sub-sessions if the chat is with the main bot
  const { getMainBotJid } = require("../core/SessionManager");
  const mainBotJid = getMainBotJid();
  if (mainBotJid && jidNormalizedUser(from) === jidNormalizedUser(mainBotJid)) {
    return;
  }

  const sender = isGroup ? (m.key.participant || from) : from;
  const fromMe = m.key.fromMe;
  const senderNumber = sender.split("@")[0];

  // Extract body
  const body =
    m.message.conversation ||
    m.message.extendedTextMessage?.text ||
    m.message.imageMessage?.caption ||
    m.message.videoMessage?.caption ||
    "";

  // Load current runtime settings
  const fs = require("fs-extra");
  const settings = await fs.readJson(path.join(__dirname, "../settings.json")).catch(() => ({
    open_mode: false
  }));

  // Precise Logging of Incoming Messages
  const logText = getMsgDescription(m, body);
  if (logText && logText !== "[System/Other]") {
    const timeStr = new Date().toLocaleTimeString();
    const chatName = isGroup ? `Group: ${from}` : (isNewsletter ? `Channel: ${from}` : "Private DM");
    console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[36m[INCOMING USER - ${userPhone}]\x1b[0m ${chatName} | Sender: @${senderNumber} | Text: "${logText}" | fromMe: ${fromMe}`);
  }

  // Auto-Reply intercept (before private mode access checks)
  if (!fromMe && !isNewsletter) {
    const { handleAutoReplyCheck } = require("../lib/autoReplyHelper");
    const isAutoReplied = await handleAutoReplyCheck(sock, m, body);
    if (isAutoReplied) return;
  }

  // Access check: If private mode, only respond to messages sent by the session owner themselves or channel posts
  if (!settings.open_mode && !fromMe && !isNewsletter) {
    return;
  }

  // Load custom prefix if any from user's private database
  let prefix = config.PREFIX;
  try {
    const { UserSetting } = await getUserDb(userPhone);
    const prefixSetting = await UserSetting.findByPk("prefix");
    if (prefixSetting) {
      prefix = prefixSetting.value;
    }
  } catch (e) {
    console.error(`[USER HANDLER] Failed to load custom prefix for ${userPhone}:`, e.message);
  }

  if (!body.startsWith(prefix)) return;

  const args = body.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  const ownerJid = config.OWNER_NUMBER.includes("@")
    ? config.OWNER_NUMBER
    : `${config.OWNER_NUMBER}@s.whatsapp.net`;

  // Owner guard checks if this session belongs to the owner, if command sender is owner, or if channel post
  const isOwner = jidNormalizedUser(sock.user.id) === jidNormalizedUser(ownerJid) || isNewsletter;


  // Check if dynamic plugin exists
  const plugin = plugins.get(command);
  if (plugin) {
    // Guards
    if (plugin.ownerOnly && !isOwner) {
      return; // restricted to owner
    }
    if (plugin.groupOnly && !isGroup) {
      return sock.sendMessage(from, { text: "❌ This command can only be used in group chats." }, { quoted: m });
    }
    if (plugin.privateOnly && (isGroup || isNewsletter)) {
      return sock.sendMessage(from, { text: "❌ This command can only be used in private chats." }, { quoted: m });
    }

    const msg = normalizeMessage(m);
    const db = await getUserDb(userPhone);

    try {
      await plugin.execute(sock, msg, args, config, db, settings);
    } catch (err) {
      // Execute failed silently to preserve user session privacy
    }
    return;
  }

  switch (command) {
    case "ping": {
      const start = Date.now();
      const pingMsg = await sock.sendMessage(from, { text: "⚡ Pinging..." }, { quoted: m });
      const latency = Date.now() - start;
      await sock.sendMessage(from, {
        text: `🚀 *Pong! Latency:* \`${latency}ms\`\n👤 *Session:* ${userPhone}`
      }, { quoted: pingMsg || m });
      break;
    }

    case "runtime": {
      const uptime = process.uptime();
      const h = Math.floor(uptime / 3600);
      const mMin = Math.floor((uptime % 3600) / 60);
      const s = Math.floor(uptime % 60);
      await sock.sendMessage(from, {
        text: `🕒 *Nancy Uptime:* \`${h}h ${mMin}m ${s}s\``
      }, { quoted: m });
      break;
    }

    case "prefix": {
      const newPrefix = args[0]?.trim();
      if (!newPrefix) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`${prefix}prefix NEW_PREFIX\`\nExample: \`${prefix}prefix !\`` }, { quoted: m });
      }

      try {
        const { UserSetting } = await getUserDb(userPhone);
        await UserSetting.upsert({ key: "prefix", value: newPrefix });
        await sock.sendMessage(from, { text: `✅ *Prefix successfully changed to:* \`${newPrefix}\`` }, { quoted: m });
      } catch (err) {
        console.error("Prefix change error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to update prefix in your database." }, { quoted: m });
      }
      break;
    }

    // 👑 OWNER-ONLY COMMAND FORWARDING (allows owner to control bot settings from their sub-session)
    case "approve":
    case "reject":
    case "ban":
    case "unban":
    case "users":
    case "stats":
    case "open":
    case "close": {
      if (!isOwner) return;
      // We can forward the command to MasterHandler or call it directly by importing
      const { handleMasterMessage } = require("./MasterHandler");
      await handleMasterMessage(sock, m);
      break;
    }

    default:
      break;
  }
}

module.exports = {
  handleUserMessage
};
