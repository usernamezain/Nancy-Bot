// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Utilities
//  Common helper functions for downloading media and parsing messages.
// ─────────────────────────────────────────────────────────────────────────────

const { downloadContentFromMessage } = require("@whiskeysockets/baileys");

/**
 * Downloads media payload stream from Baileys message
 * @param {any} message 
 * @param {string} type 
 * @returns {Promise<Buffer>}
 */
async function downloadMedia(message, type) {
  const stream = await downloadContentFromMessage(message, type);
  let buffer = Buffer.from([]);
  for await (const chunk of stream) {
    buffer = Buffer.concat([buffer, chunk]);
  }
  return buffer;
}

/**
 * Traverses and unpacks viewOnce wrapped messages
 * @param {any} m 
 * @returns {{type: string, content: any} | null}
 */
function getCoreMessage(m) {
  if (!m) return null;
  let type = Object.keys(m)[0];
  let content = m[type];

  const wrappers = ["viewOnceMessageV2", "viewOnceMessage", "documentWithCaptionMessage", "ephemeralMessage"];
  if (wrappers.includes(type)) {
    return getCoreMessage(content.message);
  }
  
  return { type, content };
}

/**
 * Normalize raw Baileys message into developer-friendly format for plugins
 * @param {any} m 
 * @returns {any}
 */
function normalizeMessage(m) {
  const chatId = m.key.remoteJid;
  const isGroup = chatId.endsWith("@g.us");
  const sender = isGroup ? m.key.participant : chatId;
  const fromMe = m.key.fromMe;

  // Extract body
  let body = "";
  let quoted = null;
  if (m.message) {
    const ephem = m.message.ephemeralMessage ? m.message.ephemeralMessage.message : m.message;
    body =
      ephem.conversation ||
      ephem.extendedTextMessage?.text ||
      ephem.imageMessage?.caption ||
      ephem.videoMessage?.caption ||
      "";

    const contextInfo = ephem.extendedTextMessage?.contextInfo ||
                        ephem.imageMessage?.contextInfo ||
                        ephem.videoMessage?.contextInfo ||
                        ephem.audioMessage?.contextInfo ||
                        ephem.documentMessage?.contextInfo ||
                        ephem.stickerMessage?.contextInfo;

    if (contextInfo?.quotedMessage) {
      const q = contextInfo.quotedMessage;
      quoted = {
        stanzaId: contextInfo.stanzaId,
        participant: contextInfo.participant,
        message: q,
        text: q.conversation ||
              q.extendedTextMessage?.text ||
              q.imageMessage?.caption ||
              q.videoMessage?.caption ||
              ""
      };
    }
  }

  return {
    chatId,
    sender,
    isGroup,
    fromMe,
    body,
    quoted,
    raw: m
  };
}

module.exports = {
  downloadMedia,
  getCoreMessage,
  normalizeMessage
};
