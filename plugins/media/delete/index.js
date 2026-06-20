// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Delete Message
//  Deletes a replied message (requires admin privileges if deleting others' messages in groups).
// ─────────────────────────────────────────────────────────────────────────────

const { jidNormalizedUser } = require("@whiskeysockets/baileys");

module.exports = {
  name: "delete",
  aliases: ["del", "trash"],
  category: "media",
  description: "Delete a replied message (bot message or any message if group admin).",
  usage: ".delete (as reply)",
  example: ".delete",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw, quoted } = msg;

    if (!quoted) {
      return sock.sendMessage(chatId, { text: "❌ Please reply to the message you want to delete." }, { quoted: raw });
    }

    try {
      const key = {
        remoteJid: chatId,
        fromMe: quoted.participant === jidNormalizedUser(sock.user.id),
        id: quoted.stanzaId,
        participant: quoted.participant,
      };

      await sock.sendMessage(chatId, { delete: key });
    } catch (err) {
      console.error("Delete command failure:", err.message);
      await sock.sendMessage(chatId, { 
        text: "❌ *Delete Failed:* If deleting someone else's message in a group, I must be promoted to admin." 
      }, { quoted: raw });
    }
  }
};
