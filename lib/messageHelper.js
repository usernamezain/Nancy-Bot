// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Message Helper & Database Store
//  Handles saving incoming messages to SQLite and processing Anti-Delete (REVOKE)
// ─────────────────────────────────────────────────────────────────────────────

const { jidNormalizedUser, downloadContentFromMessage } = require("@whiskeysockets/baileys");
const fs = require("fs-extra");
const path = require("path");
const { Message } = require("./db/master");
const { downloadMedia, getMessageTimestamp } = require("./utils");

// Set of processed revoke message IDs to prevent double alerts
const processedRevokes = new Set();

/**
 * Extract body text and media from any incoming message
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} msg 
 * @returns {Promise<{text: string|null, mediaType: string|null, mediaBuffer: Buffer|null}>}
 */
async function extractMessageContent(msg) {
  const mContent = msg.message;
  if (!mContent) return { text: null, mediaType: null, mediaBuffer: null };

  let text = null;
  let mediaType = null;
  let mediaBuffer = null;

  const type = Object.keys(mContent)[0];

  if (type === "conversation") {
    text = mContent.conversation;
  } else if (type === "extendedTextMessage") {
    text = mContent.extendedTextMessage.text;
  } else if (type === "imageMessage") {
    mediaType = "image";
    text = mContent.imageMessage.caption || null;
  } else if (type === "videoMessage") {
    mediaType = "video";
    text = mContent.videoMessage.caption || null;
  } else if (type === "stickerMessage") {
    mediaType = "sticker";
  } else if (type === "audioMessage") {
    mediaType = "audio";
  } else if (type === "documentMessage") {
    mediaType = "document";
    text = mContent.documentMessage.caption || null;
  } else if (type === "viewOnceMessageV2" || type === "viewOnceMessage") {
    const viewOnceMsg = mContent.viewOnceMessageV2?.message || mContent.viewOnceMessage?.message;
    if (viewOnceMsg) {
      const vType = Object.keys(viewOnceMsg)[0];
      mediaType = vType.replace("Message", "");
      text = viewOnceMsg[vType].caption || null;
      try {
        mediaBuffer = await downloadMedia(viewOnceMsg[vType], mediaType).catch(() => null);
      } catch (err) {
        console.error("[Anti-ViewOnce Download Error]:", err.message);
      }
    }
  }

  // Auto-download small images or stickers for anti-delete tracking
  if (["image", "sticker"].includes(mediaType) && !mediaBuffer) {
    try {
      const mediaKey = mContent.imageMessage || mContent.stickerMessage;
      mediaBuffer = await downloadMedia(mediaKey, mediaType).catch(() => null);
    } catch (e) {
      // Ignore download errors silently
    }
  }

  return { text, mediaType, mediaBuffer };
}

/**
 * Saves any incoming message into SQLite database, and purges older messages.
 * @param {import("@whiskeysockets/baileys").WASocket} sock
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} msg
 */
async function saveIncomingMessage(sock, msg) {
  try {
    if (!msg.message) return;
    const msgId = msg.key.id;
    const chatId = msg.key.remoteJid;
    if (chatId === "status@broadcast") return;

    const sender = msg.key.participant || msg.key.remoteJid;
    const timestamp = getMessageTimestamp(msg) || Math.floor(Date.now() / 1000);

    // Check if message type is a revoked message
    const type = Object.keys(msg.message)[0];
    if (type === "protocolMessage") {
      const pMsg = msg.message.protocolMessage;
      if (pMsg.type === 0 || pMsg.type === "REVOKE") {
        await handleMessageDelete(sock, msg, pMsg.key?.id);
        return;
      }
    }

    // Skip distribution keys
    if (type === "senderKeyDistributionMessage") return;

    // Ensure message is in L1 memory cache
    const { storeMessage } = require("./messageStore");
    storeMessage(msg);

    // Check if already stored to avoid duplicates
    const exists = await Message.findByPk(msgId);
    if (exists) {
      if (!exists.rawMessage && msg.message) {
        await exists.update({
          rawMessage: JSON.stringify(msg.message),
          fromMe: !!msg.key.fromMe
        }).catch(() => {});
      }
      return;
    }

    const { text, mediaType, mediaBuffer } = await extractMessageContent(msg);

    // Save to database
    await Message.create({
      msgId,
      chatId,
      sender,
      text,
      mediaType,
      mediaBuffer,
      timestamp,
      rawMessage: msg.message ? JSON.stringify(msg.message) : null,
      fromMe: !!msg.key.fromMe
    });

  } catch (err) {
    console.error("[Message Store Error]:", err.message);
  }
}

// Periodic background cleanup: Purge messages older than 24 hours once per hour
let purgeIntervalStarted = false;
function startMessagePurgeTimer() {
  if (purgeIntervalStarted) return;
  purgeIntervalStarted = true;

  const purge = async () => {
    try {
      const oneDayAgo = Math.floor(Date.now() / 1000) - (24 * 60 * 60);
      const { Op } = require("./db/master");
      const count = await Message.destroy({
        where: {
          timestamp: {
            [Op.lt]: oneDayAgo
          }
        }
      });
      if (count > 0) {
        console.log(`\x1b[90m[DB CLEANUP]\x1b[0m Purged ${count} expired messages (>24h).`);
      }
    } catch (e) {
      console.error("[DB CLEANUP ERROR]:", e.message);
    }
  };

  setTimeout(purge, 30000);
  setInterval(purge, 60 * 60 * 1000);
}

startMessagePurgeTimer();

/**
 * Process deleted messages (REVOKE) and send details/media back to user/owner
 * @param {import("@whiskeysockets/baileys").WASocket} sock 
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} msg 
 * @param {string} deletedMsgId 
 */
async function handleMessageDelete(sock, msg, deletedMsgId) {
  if (!deletedMsgId) return;
  if (processedRevokes.has(deletedMsgId)) return;
  processedRevokes.add(deletedMsgId);

  // Keep processedRevokes list size capped
  if (processedRevokes.size > 500) {
    const firstVal = processedRevokes.values().next().value;
    processedRevokes.delete(firstVal);
  }

  try {
    // Look up original message in SQLite
    const originalMsg = await Message.findByPk(deletedMsgId);
    if (!originalMsg) return; // Not stored or already purged

    const from = msg.key.remoteJid;
    const deleter = msg.key.participant || msg.key.remoteJid;
    const isGroup = from.endsWith("@g.us");

    // Determine antidelete mode and target JID dynamically from SQL database
    let antidelete = "off";
    let antideleteTarget = "";

    try {
      if (sock.isMaster) {
        const { MasterSetting } = require("./db/master");
        const adSetting = await MasterSetting.findByPk("antidelete");
        if (adSetting) antidelete = adSetting.value;
        const targetSetting = await MasterSetting.findByPk("antidelete_target");
        if (targetSetting) antideleteTarget = targetSetting.value;
      } else {
        const { getUserDb } = require("./db/userDb");
        const phone = sock.phone || jidNormalizedUser(sock.user.id).split("@")[0];
        const userDb = await getUserDb(phone);
        const adSetting = await userDb.UserSetting.findByPk("antidelete");
        if (adSetting) antidelete = adSetting.value;
        const targetSetting = await userDb.UserSetting.findByPk("antidelete_target");
        if (targetSetting) antideleteTarget = targetSetting.value;
      }
    } catch (e) {
      console.error("[Anti-Delete Settings Fetch Error]:", e.message);
    }

    const mode = (antidelete || "off").toLowerCase();
    if (mode === "off") return;
    if (mode === "p" && isGroup) return; // private-only
    if (mode === "g" && !isGroup) return; // group-only

    // Determine target recipient (owner JID for master, self JID for user sessions)
    let targetJid = antideleteTarget;
    if (!targetJid) {
      if (sock.isMaster) {
        const config = require("../config");
        targetJid = config.OWNER_NUMBER.includes("@")
          ? config.OWNER_NUMBER
          : `${config.OWNER_NUMBER}@s.whatsapp.net`;
      } else {
        targetJid = jidNormalizedUser(sock.user.id);
      }
    }

    const timeStr = new Date().toLocaleTimeString();
    let report = 
      `🛡️ *乂 ANTI-DELETE DETECTED 乂*\n\n` +
      `🗑️ *Deleted By:* @${deleter.split("@")[0]}\n` +
      `👤 *Original Sender:* @${originalMsg.sender.split("@")[0]}\n` +
      `🕒 *Time:* ${timeStr}\n`;

    if (isGroup) {
      report += `👥 *Group JID:* \`${from}\`\n`;
    }

    if (originalMsg.text) {
      report += `💬 *Message text:* \`\`\`${originalMsg.text}\`\`\`\n`;
    }

    // Send textual report
    await sock.sendMessage(targetJid, {
      text: report,
      mentions: [deleter, originalMsg.sender]
    });

    // If deleted message contained media, restore it
    if (originalMsg.mediaBuffer && originalMsg.mediaType) {
      await sock.sendMessage(targetJid, {
        [originalMsg.mediaType]: originalMsg.mediaBuffer,
        caption: `🛡️ *Restored media from original message*`,
        contextInfo: { mentionedJid: [originalMsg.sender] }
      });
    }

  } catch (err) {
    console.error("[Anti-Delete Notification Error]:", err.message);
  }
}

module.exports = {
  extractMessageContent,
  saveIncomingMessage,
  handleMessageDelete
};
