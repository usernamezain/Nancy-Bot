// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Delete Message (.delete / .del)
//  Deletes the bot's replied-to message or the message being quoted.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  name: "delete",
  aliases: ["del", "unsend"],
  category: "media",
  description: "Delete a specific message (reply to it). If the bot sent it, it gets deleted for everyone.",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;

    const ephem = raw.message?.ephemeralMessage
      ? raw.message.ephemeralMessage.message
      : raw.message;

    const contextInfo =
      ephem?.extendedTextMessage?.contextInfo ||
      ephem?.imageMessage?.contextInfo ||
      ephem?.videoMessage?.contextInfo;

    if (!contextInfo?.stanzaId) {
      return sock.sendMessage(from, {
        text: "❌ *Reply to a message* to delete it.\n\n*Usage:* Reply to any message with `.delete`"
      }, { quoted: raw });
    }

    try {
      await sock.sendMessage(from, { react: { text: "🗑️", key: raw.key } });

      // Build the key to delete
      const msgKey = {
        remoteJid: from,
        id: contextInfo.stanzaId,
        fromMe: contextInfo.participant
          ? false
          : true, // if participant exists it was from someone else
        participant: contextInfo.participant || undefined
      };

      await sock.sendMessage(from, {
        delete: msgKey
      });

      await sock.sendMessage(from, { react: { text: "✅", key: raw.key } });

    } catch (err) {
      console.error("[delete] Error:", err.message);
      await sock.sendMessage(from, {
        text: "❌ Failed to delete the message. I may not have permission, or the message is too old."
      }, { quoted: raw });
    }
  }
};
