// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — JID Information
//  Retrieves the WhatsApp JID of the user, group, or replied contact.
// ─────────────────────────────────────────────────────────────────────────────

const { jidNormalizedUser } = require("@whiskeysockets/baileys");

module.exports = {
  name: "jid",
  aliases: ["id", "who", "getjid"],
  category: "utility",
  description: "Get the JID (WhatsApp ID) of a user, group, or yourself.",
  usage: ".jid",
  example: ".jid",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, sender, raw, quoted } = msg;

    await sock.sendMessage(chatId, { react: { text: "🔍", key: raw.key } });

    const lines = ["📋 *WhatsApp JID Information*", ""];

    if (quoted?.participant) {
      lines.push(`💬 *Replied User JID:*`);
      lines.push(`\`${quoted.participant}\``);
      lines.push("");
    }

    lines.push(`👤 *Your JID:*`);
    lines.push(`\`${sender}\``);
    lines.push("");

    if (msg.isGroup) {
      lines.push(`👥 *Group JID:*`);
      lines.push(`\`${chatId}\``);
      lines.push("");
    }

    const botJid = jidNormalizedUser(sock.user.id);
    lines.push(`🤖 *Bot JID:*`);
    lines.push(`\`${botJid}\``);
    lines.push("");
    lines.push("_Copy JID strings for use in other commands._");

    await sock.sendMessage(chatId, { text: lines.join("\n") }, { quoted: raw });

    await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });
  }
};
