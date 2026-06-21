// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Wikipedia Search
//  Queries Wikipedia articles for summary information and URLs.
// ─────────────────────────────────────────────────────────────────────────────

const wiki = require("wikijs").default;

module.exports = {
  name: "wikipedia",
  aliases: ["wiki", "wikip"],
  category: "search",
  description: "Search for article summaries on Wikipedia.",
  usage: ".wikipedia <query>",
  example: ".wikipedia Javascript",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw, quoted } = msg;

    let query = args.join(" ").trim();
    if (!query && quoted) {
      query = quoted.text;
    }

    if (!query) {
      return sock.sendMessage(chatId, {
        text: `📚 *Wikipedia Search*\n\n` +
              `*Usage:* \`${config.PREFIX}wikipedia <search_query>\` or reply to a text message.\n` +
              `*Example:* \`${config.PREFIX}wikipedia Artificial Intelligence\``
      }, { quoted: raw });
    }

    await sock.sendMessage(chatId, { react: { text: "🔍", key: raw.key } });
    const progressMsg = await sock.sendMessage(chatId, { text: `🔎 Searching Wikipedia for: *${query}*...` }, { quoted: raw });

    try {
      const page = await wiki().page(query);
      const summary = await page.summary();
      const url = page.url();

      let text = `*📚 Wikipedia article: ${query.toUpperCase()}*\n\n`;
      text += `${summary.substring(0, 1500)}`;
      if (summary.length > 1500) {
        text += "...";
      }
      text += `\n\n🔗 *Full Article Link:* ${url}\n\n— _Powered by ${config.BOT_NAME}_`;

      await sock.sendMessage(chatId, { text }, { quoted: raw });
      await sock.sendMessage(chatId, { delete: progressMsg.key });
      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

    } catch (err) {
      console.error("Wikipedia search error:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(chatId, { text: `❌ *Topic not found:* Could not retrieve a Wikipedia entry for "${query}".` }, { quoted: raw });
    }
  }
};
