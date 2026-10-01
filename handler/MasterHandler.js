// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Master Message Handler
//  Handles all messages received on Nancy's main WhatsApp number.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");
const NodeCache = require("node-cache");
const { jidNormalizedUser } = require("@whiskeysockets/baileys");

const config = require("../config");
const { User } = require("../lib/db/master");
const SessionManager = require("../core/SessionManager");
const { plugins } = require("../core/PluginLoader");
const { normalizeMessage, getMsgDescription } = require("../lib/utils");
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
  const isNewsletter = from.endsWith("@newsletter");
  const sender = isGroup ? (m.key.participant || from) : from;
  const fromMe = m.key.fromMe;
  const senderNumber = sender.split("@")[0];

  const ownerJid = config.OWNER_NUMBER.includes("@")
    ? config.OWNER_NUMBER
    : `${config.OWNER_NUMBER}@s.whatsapp.net`;

  // Treat newsletter posts as authorized (since only channel admins can post)
  const isOwner = fromMe || jidNormalizedUser(sender) === jidNormalizedUser(ownerJid) || isNewsletter;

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

  const timeStr = new Date().toLocaleTimeString();

  // Precise Logging of Incoming Messages
  const logText = getMsgDescription(m, body);
  if (logText && logText !== "[System/Other]") {
    const chatName = isGroup ? `Group: ${from}` : (isNewsletter ? `Channel: ${from}` : "Private DM");
    console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[35m[INCOMING MAIN]\x1b[0m ${chatName} | Sender: @${senderNumber} | Text: "${logText}" | fromMe: ${fromMe}`);
  }

  // GhostWatch: mark sender as replied
  try {
    const tracker = require("../lib/tracker");
    if (tracker.ghostEnabled() && !fromMe && !isGroup && !isNewsletter) {
      tracker.markReplied(sender);
    }
  } catch (err) {}

  // 🛡️ Group Anti-Link check
  if (isGroup && body) {
    const { handleIncomingAntilink } = require("../lib/antilinkHelper");
    const wasHandled = await handleIncomingAntilink(sock, m, body, isOwner);
    if (wasHandled) return; // Halt further processing if message was deleted/handled
  }

  const prefix = config.PREFIX;
  let isCommand = body.startsWith(prefix);
  let args = [];
  let command = "";

  if (isCommand) {
    args = body.slice(prefix.length).trim().split(/ +/);
    command = args.shift().toLowerCase();
  } else if (body.startsWith("-aiskill")) {
    isCommand = true;
    args = body.slice("-aiskill".length).trim().split(/ +/);
    command = "aiskill";
  } else if (body.startsWith("-qnote")) {
    isCommand = true;
    args = body.slice("-qnote".length).trim().split(/ +/);
    command = "qnote";
  }

  const isRegisterCommand = isCommand && command === "register";

  // Auto-Reply intercept (before private mode access checks)
  if (!fromMe && !isNewsletter) {
    const { handleAutoReplyCheck } = require("../lib/autoReplyHelper");
    const isAutoReplied = await handleAutoReplyCheck(sock, m, body);
    if (isAutoReplied) return;
  }

  // Check if sender is registered and approved (active)
  const user = await User.findByPk(senderNumber);
  const isActiveUser = user && user.status === "active";

  // Check if bot was mentioned or quoted
  const ephem = m.message?.ephemeralMessage ? m.message.ephemeralMessage.message : m.message;
  const contextInfo = ephem?.extendedTextMessage?.contextInfo ||
                      ephem?.imageMessage?.contextInfo ||
                      ephem?.videoMessage?.contextInfo;
  const botJid = sock.user?.id ? jidNormalizedUser(sock.user.id) : null;
  const mentionedJids = (contextInfo?.mentionedJid || []).map(jidNormalizedUser);
  const isBotMentioned = botJid && (
    mentionedJids.includes(botJid) ||
    (contextInfo?.participant && jidNormalizedUser(contextInfo.participant) === botJid)
  );

  // 🔒 Private mode check: if closed, block if not owner, not active user, not register command, and not bot mentioned
  if (!settings.open_mode && !isOwner && !isActiveUser && !isRegisterCommand && !isBotMentioned) {
    return;
  }

  // 🔓 Public mode greeting check for new users
  if (settings.open_mode && !isOwner && !isCommand) {
    if (!isGroup && !isNewsletter && !greetedUsers.has(sender)) {
      greetedUsers.set(sender, true);
      const welcomeMsg = config.WELCOME_MESSAGE || 
        `🤍 *Hey! I'm Nancy.*\n` +
        `This bot is currently public! You can run commands using the prefix *${prefix}*.\n\n` +
        `— _Powered by Mughal Dev_`;
      await sock.sendMessage(from, { text: welcomeMsg }).catch(() => {});
    }
  }

  if (!isCommand) {
    // Run any monitor hooks on plugins (like autoreact, tracker, etc.)
    for (const p of plugins.values()) {
      const monitorFn = p.monitor || p._monitor;
      if (typeof monitorFn === "function") {
        try {
          const compatM = {
            key: {
              remoteJid: from,
              fromMe: fromMe,
              id: m.key.id,
              participant: sender
            },
            message: m.message
          };
          monitorFn(sock, compatM).catch(() => {});
        } catch (e) {}
      }
    }
    return;
  }

  console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[35m[COMMAND MAIN]\x1b[0m Executing: .${command} | Args: ${JSON.stringify(args)}`);

  // Send composing presence update to WhatsApp for immediate websocket warmup
  await sock.sendPresenceUpdate("composing", from).catch(() => {});

  // Check if dynamic plugin exists
  const plugin = plugins.get(command);
  if (plugin) {
    // Guards
    if (plugin.ownerOnly && !isOwner) {
      console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[33m[GUARD MAIN]\x1b[0m Command .${command} blocked: Owner only`);
      return;
    }
    if (plugin.groupOnly && !isGroup) {
      console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[33m[GUARD MAIN]\x1b[0m Command .${command} blocked: Group only`);
      return;
    }
    if (plugin.privateOnly && (isGroup || isNewsletter)) {
      console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[33m[GUARD MAIN]\x1b[0m Command .${command} blocked: Private only`);
      return;
    }

    const msg = normalizeMessage(m);
    msg.isBotAdmin = isOwner;
    msg.isSessionOwner = isOwner;
    msg.prefix = prefix;
    try {
      await plugin.execute(sock, msg, args, config, null, settings);
      console.log(`\x1b[90m[${timeStr}]\x1b[0m \x1b[35m[RESPONSE MAIN]\x1b[0m Command .${command} completed successfully.`);
    } catch (err) {
      console.error(`\x1b[90m[${timeStr}]\x1b[0m \x1b[31m[ERROR MAIN]\x1b[0m Command .${command} failed:`, err.message);
    }
    return;
  }

  // Route Commands
  switch (command) {
    // 👤 USER REGISTRATION
    case "register": {
      try {
        const existingUser = await User.findByPk(senderNumber);
        if (existingUser) {
          if (existingUser.status === "pending") {
            await sock.sendMessage(from, { text: `⏳ *Your registration request is already pending owner approval.*` }, { quoted: m });
          } else if (existingUser.status === "active") {
            await sock.sendMessage(from, { text: `✅ *You are already approved!*\nUse \`.pair\` to start your session.` }, { quoted: m });
          } else if (existingUser.status === "banned") {
            await sock.sendMessage(from, { text: `🚫 *You are banned from using Nancy Bot.*` }, { quoted: m });
          } else if (existingUser.status === "rejected") {
            await sock.sendMessage(from, { text: `❌ *Your access request was rejected by the owner.*` }, { quoted: m });
          }
          return;
        }

        // Save pending request to DB
        await User.create({
          phone: senderNumber,
          status: "pending",
        });

        // Notify Owner
        const ownerMsg = 
          `👤 *New User Registration Request*\n\n` +
          `• *Phone:* @${senderNumber}\n` +
          `• *Time:* ${new Date().toLocaleString()}\n\n` +
          `Type \`.approve ${senderNumber}\` to approve.\n` +
          `Type \`.reject ${senderNumber}\` to reject.`;
        await sock.sendMessage(ownerJid, { text: ownerMsg, mentions: [sender] });

        // Notify User
        const userMsg = 
          `📝 *Registration request submitted successfully!*\n\n` +
          `Your request has been forwarded to the owner.\n` +
          `You will receive a notification here once approved.\n\n` +
          `— _Powered by Mughal Dev_`;
        await sock.sendMessage(from, { text: userMsg }, { quoted: m });

      } catch (err) {
        console.error("Registration error:", err);
        await sock.sendMessage(from, { text: "❌ Registration failed. Please try again later." }, { quoted: m });
      }
      break;
    }

    case "pair": {
      try {
        const user = await User.findByPk(senderNumber);
        if (!user || user.status !== "active") {
          return sock.sendMessage(from, { 
            text: `❌ *Access Denied.*\nYour number must be approved by the owner before pairing.\nSend \`.register\` to request access.` 
          }, { quoted: m });
        }

        let targetPhone = args[0]?.replace(/[^0-9]/g, "");
        if (!targetPhone) {
          targetPhone = senderNumber;
        }

        if (targetPhone.length < 10 || targetPhone.length > 15) {
          return sock.sendMessage(from, {
            text: `❌ *Invalid Phone Number.*\nPlease enter a valid phone number with country code (10-15 digits, no +, spaces, or dashes).\n\n*Example:* \`.pair 917795420324\``
          }, { quoted: m });
        }

        const botNumber = jidNormalizedUser(sock.user.id).split("@")[0];
        if (targetPhone === botNumber) {
          return sock.sendMessage(from, { text: "❌ You cannot pair the main bot number as a sub-session." }, { quoted: m });
        }

        // Save target paired phone to master DB for restoration on boot
        user.pairedPhone = targetPhone;
        await user.save();

        await sock.sendMessage(from, { text: `⏳ *Pairing initialized for @${targetPhone}...*\nRequesting pairing code from WhatsApp. Please wait.` }, { quoted: m });
        await SessionManager.startSession(targetPhone, sock, from);
      } catch (err) {
        console.error("Pair command error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to initialize pairing session." }, { quoted: m });
      }
      break;
    }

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

    case "approve": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.approve PHONE\`\nExample: \`.approve 923124030056\`` }, { quoted: m });
      }

      try {
        let user = await User.findByPk(targetPhone);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + (settings.default_expiry_days || 30));

        if (!user) {
          user = await User.create({
            phone: targetPhone,
            status: "active",
            approvedAt: new Date(),
            expiresAt,
          });
        } else {
          user.status = "active";
          user.approvedAt = new Date();
          user.expiresAt = expiresAt;
          await user.save();
        }

        const userJid = `${targetPhone}@s.whatsapp.net`;
        const approvalMsg = 
          `🎉 *Your Nancy Bot Access has been APPROVED!*\n\n` +
          `• *Expires At:* ${expiresAt.toLocaleDateString()} (30 days)\n` +
          `• *Access Type:* Free (Pairing Allowed)\n\n` +
          `Type \`.pair\` to request your pairing code and start your private session!\n\n` +
          `— _Powered by Mughal Dev_`;
        await sock.sendMessage(userJid, { text: approvalMsg }).catch(() => {});

        await sock.sendMessage(from, { text: `✅ *Approved @${targetPhone} successfully for 30 days.*`, mentions: [userJid] }, { quoted: m });
      } catch (err) {
        console.error("Approve error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to approve user." }, { quoted: m });
      }
      break;
    }

    case "reject": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.reject PHONE\`\nExample: \`.reject 923124030056\`` }, { quoted: m });
      }

      try {
        const user = await User.findByPk(targetPhone);
        if (!user) {
          return sock.sendMessage(from, { text: `❌ User @${targetPhone} not found in database.` }, { quoted: m });
        }

        user.status = "rejected";
        await user.save();

        const userJid = `${targetPhone}@s.whatsapp.net`;
        await sock.sendMessage(userJid, { text: `❌ *Your access request to Nancy Bot was rejected by the owner.*` }).catch(() => {});

        await sock.sendMessage(from, { text: `❌ *Rejected @${targetPhone}.*` }, { quoted: m });
      } catch (err) {
        console.error("Reject error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to reject user." }, { quoted: m });
      }
      break;
    }

    case "ban": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.ban PHONE\`\nExample: \`.ban 923124030056\`` }, { quoted: m });
      }

      try {
        let user = await User.findByPk(targetPhone);
        if (!user) {
          user = await User.create({ phone: targetPhone, status: "banned" });
        } else {
          user.status = "banned";
          await user.save();
        }

        const userJid = `${targetPhone}@s.whatsapp.net`;
        await sock.sendMessage(userJid, { text: `🚫 *You have been banned from using Nancy Bot.*` }).catch(() => {});

        await sock.sendMessage(from, { text: `🚫 *Banned @${targetPhone} and locked registry.*` }, { quoted: m });
      } catch (err) {
        console.error("Ban error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to ban user." }, { quoted: m });
      }
      break;
    }

    case "unban": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.unban PHONE\`\nExample: \`.unban 923124030056\`` }, { quoted: m });
      }

      try {
        const user = await User.findByPk(targetPhone);
        if (!user) {
          return sock.sendMessage(from, { text: `❌ User @${targetPhone} not found in database.` }, { quoted: m });
        }

        user.status = "active";
        await user.save();

        const userJid = `${targetPhone}@s.whatsapp.net`;
        await sock.sendMessage(userJid, { text: `✅ *Your ban has been lifted. You can now use Nancy Bot again.*` }).catch(() => {});

        await sock.sendMessage(from, { text: `✅ *Unbanned @${targetPhone}.*` }, { quoted: m });
      } catch (err) {
        console.error("Unban error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to unban user." }, { quoted: m });
      }
      break;
    }

    case "kick":
    case "unpair": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.kick PHONE\`\nExample: \`.kick 923124030056\`` }, { quoted: m });
      }

      try {
        await SessionManager.stopSession(targetPhone);
        const resolvedSessionsRoot = path.resolve(config.USER_SESSIONS_DIR);
        const userSessionDir = path.join(resolvedSessionsRoot, targetPhone);
        const resolvedUserDir = path.resolve(userSessionDir);
        if (
          targetPhone &&
          resolvedUserDir &&
          resolvedUserDir !== resolvedSessionsRoot &&
          resolvedUserDir.includes(targetPhone) &&
          !resolvedUserDir.endsWith("nancy_main")
        ) {
          await fs.remove(resolvedUserDir).catch(() => {});
        } else {
          console.warn(`[KICK SAFETY] Prevented deletion of root or invalid directory for phone ${targetPhone}:`, resolvedUserDir);
        }

        const userJid = `${targetPhone}@s.whatsapp.net`;
        await sock.sendMessage(userJid, { text: `⚠️ *Your Nancy Bot session was disconnected by the owner.*` }).catch(() => {});
        await sock.sendMessage(from, { text: `✅ *Successfully disconnected and cleared session for @${targetPhone}.*` }, { quoted: m });
      } catch (err) {
        console.error("Kick error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to end user session." }, { quoted: m });
      }
      break;
    }

    case "expiry": {
      if (!isOwner) return;
      const targetPhone = args[0]?.replace(/[^0-9]/g, "");
      const days = parseInt(args[1] || "30");
      if (!targetPhone) {
        return sock.sendMessage(from, { text: `⚠️ *Usage:* \`.expiry PHONE DAYS\`\nExample: \`.expiry 923124030056 60\`` }, { quoted: m });
      }

      try {
        const user = await User.findByPk(targetPhone);
        if (!user) {
          return sock.sendMessage(from, { text: `❌ User @${targetPhone} not found in database.` }, { quoted: m });
        }

        const newExpiry = new Date();
        newExpiry.setDate(newExpiry.getDate() + days);
        user.expiresAt = newExpiry;
        user.status = "active"; // Re-activate if they were expired
        await user.save();

        // Reset expiry warning flag in their per-user DB
        try {
          const { getUserDb } = require("../lib/db/userDb");
          const { UserSetting } = await getUserDb(targetPhone);
          await UserSetting.upsert({ key: "expiry_warning_sent", value: "false" });
        } catch (e) {
          console.error("Warning reset error:", e.message);
        }

        const userJid = `${targetPhone}@s.whatsapp.net`;
        await sock.sendMessage(userJid, {
          text: `🎉 *Your Nancy Bot access has been extended!*\n\n• *New Expiration:* ${newExpiry.toLocaleDateString()} (${days} days)\n\n— _Powered by Mughal Dev_`
        }).catch(() => {});

        await sock.sendMessage(from, { text: `✅ *Extended expiry for @${targetPhone} by ${days} days.* (Expires: ${newExpiry.toLocaleDateString()})` }, { quoted: m });
      } catch (err) {
        console.error("Expiry update error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to update user expiry." }, { quoted: m });
      }
      break;
    }

    case "broadcast": {
      if (!isOwner) return;
      const broadcastText = args.join(" ").trim();
      if (!broadcastText) {
        return sock.sendMessage(from, { text: "⚠️ Please specify a message to broadcast." }, { quoted: m });
      }

      try {
        const activeUsers = await User.findAll({ where: { status: "active" } });
        if (activeUsers.length === 0) {
          return sock.sendMessage(from, { text: "⚠️ No active users found to broadcast to." }, { quoted: m });
        }

        await sock.sendMessage(from, { text: `⏳ Sending broadcast to ${activeUsers.length} active users...` }, { quoted: m });

        let successCount = 0;
        for (const user of activeUsers) {
          const userJid = `${user.phone}@s.whatsapp.net`;
          try {
            await sock.sendMessage(userJid, {
              text: `📢 *Nancy Bot Broadcast Message*\n\n${broadcastText}\n\n— _Powered by Mughal Dev_`
            });
            successCount++;
          } catch (e) {
            console.error(`Broadcast failed for ${user.phone}:`, e.message);
          }
          await new Promise(r => setTimeout(r, 500)); // Stagger send to prevent spam rate limit
        }

        await sock.sendMessage(from, { text: `✅ *Broadcast completed.* Successfully sent to ${successCount}/${activeUsers.length} users.` }, { quoted: m });
      } catch (err) {
        console.error("Broadcast error:", err);
        await sock.sendMessage(from, { text: "❌ Failed to complete broadcast." }, { quoted: m });
      }
      break;
    }

    case "users": {
      if (!isOwner) return;
      try {
        const users = await User.findAll({ order: [["registeredAt", "DESC"]] });
        if (users.length === 0) {
          return sock.sendMessage(from, { text: "📋 *Nancy Bot User Registry is empty.*" }, { quoted: m });
        }

        let userListText = `📋 *Nancy Bot Registered Users (${users.length})*\n\n`;
        const emojiMap = { pending: "⏳", active: "✅", rejected: "❌", banned: "🚫" };

        users.forEach((u, i) => {
          userListText += `${i + 1}. @${u.phone}\n`;
          userListText += `   • *Status:* ${emojiMap[u.status] || "❓"} ${u.status.toUpperCase()}\n`;
          userListText += `   • *Access:* ${u.accessType.toUpperCase()}\n`;
          if (u.expiresAt) {
            userListText += `   • *Expires:* ${new Date(u.expiresAt).toLocaleDateString()}\n`;
          }
          userListText += `\n`;
        });

        await sock.sendMessage(from, {
          text: userListText.trim(),
          mentions: users.map(u => `${u.phone}@s.whatsapp.net`)
        }, { quoted: m });
      } catch (err) {
        console.error("Users list query failure:", err);
        await sock.sendMessage(from, { text: "❌ Failed to retrieve user list." }, { quoted: m });
      }
      break;
    }

    case "stats": {
      if (!isOwner) return;
      try {
        const total = await User.count();
        const active = await User.count({ where: { status: "active" } });
        const pending = await User.count({ where: { status: "pending" } });
        const banned = await User.count({ where: { status: "banned" } });

        const statsText = 
          `📊 *Nancy Bot Statistics*\n\n` +
          `• *System Mode:* ${settings.open_mode ? "🔓 Public" : "🔒 Private"}\n` +
          `• *Main Session:* Connected\n` +
          `• *Total Users:* ${total}\n` +
          `• *Active Sessions:* ${active}\n` +
          `• *Pending Approval:* ${pending}\n` +
          `• *Banned Users:* ${banned}\n` +
          `• *Uptime:* ${formatUptime(process.uptime())}\n` +
          `• *Memory:* ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB\n\n` +
          `— _Powered by Mughal Dev_`;

        await sock.sendMessage(from, { text: statsText }, { quoted: m });
      } catch (err) {
        console.error("Stats compilation failure:", err);
        await sock.sendMessage(from, { text: "❌ Failed to compile statistics." }, { quoted: m });
      }
      break;
    }

    // ⚡ PUBLIC COMMANDS
    case "ping": {
      const start = Date.now();
      const pingMsg = await sock.sendMessage(from, { text: "⚡ Pinging Nancy..." }, { quoted: m });
      const latency = Date.now() - start;
      await sock.sendMessage(from, {
        text: `🚀 *Pong! Nancy Latency:* \`${latency}ms\``
      }, { quoted: pingMsg || m });
      break;
    }

    case "runtime":
      await sock.sendMessage(from, {
        text: `🕒 *Nancy Bot Uptime:* \`${formatUptime(process.uptime())}\``
      }, { quoted: m });
      break;

    default:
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
