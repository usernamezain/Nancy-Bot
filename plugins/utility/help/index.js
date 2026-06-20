// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Help
//  Provides general system information and lists commands.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  name: "help",
  aliases: ["h"],
  category: "utility",
  description: "Displays general help guide and commands information.",
  usage: ".help",
  example: ".help",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId } = msg;

    await sock.sendMessage(chatId, { react: { text: "⏳", key: msg.raw.key } });

    const prefix = config.PREFIX;
    const helpMsg = 
      `🤍 *Nancy WhatsApp Bot Platform*\n\n` +
      `Nancy is a multi-user WhatsApp bot platform. Each approved user can run a private connection.\n\n` +
      `💡 *General Commands:*\n` +
      `• *${prefix}menu* — Displays the categorized list of all active plugins.\n` +
      `• *${prefix}help* — Show this usage guide.\n` +
      `• *${prefix}ping* — Measure connection latency.\n` +
      `• *${prefix}runtime* — Display bot uptime.\n\n` +
      `🔑 *Session Commands (DMs to Main Number):*\n` +
      `• *${prefix}register* — Submit access request to owner.\n` +
      `• *${prefix}pair* — Start pairing process to connect your number.\n\n` +
      `— _Powered by Mughal Dev_`;

    await sock.sendMessage(chatId, { text: helpMsg }, { quoted: msg.raw });

    await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
  }
};
