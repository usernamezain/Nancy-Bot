// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — NPM Registry Search
//  Retrieves metadata details of Node package manager modules.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "npm",
  aliases: ["package", "npmsearch"],
  category: "developer",
  description: "Search for packages on the NPM registry.",
  usage: ".npm <package_name>",
  example: ".npm axios",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw } = msg;
    const packageName = args[0]?.trim();

    if (!packageName) {
      return sock.sendMessage(chatId, {
        text: `📦 *NPM Package Search*\n\n` +
              `*Usage:* \`${config.PREFIX}npm <package_name>\`\n` +
              `*Example:* \`${config.PREFIX}npm express\``
      }, { quoted: raw });
    }

    await sock.sendMessage(chatId, { react: { text: "🔍", key: raw.key } });

    try {
      const { data } = await axios.get(`https://registry.npmjs.org/${packageName}`);
      
      const latestVersion = data["dist-tags"]?.latest;
      if (!latestVersion) {
        throw new Error("Version mapping not found");
      }
      
      const versionInfo = data.versions[latestVersion];

      let text = `📦 *NPM Registry: ${data.name}*\n\n` +
                 `📝 *Desc:* ${data.description || "No description provided."}\n` +
                 `🏷️ *Version:* ${latestVersion}\n` +
                 `👤 *Author:* ${data.author?.name || "Unknown"}\n` +
                 `⚖️ *License:* ${data.license || "None"}\n` +
                 `🔗 *Homepage:* ${data.homepage || "N/A"}\n` +
                 `📂 *Main File:* ${versionInfo.main || "index.js"}\n\n` +
                 `*Install Command:*\n\`\`\`npm install ${data.name}\`\`\n\n` +
                 `— _Powered by ${config.BOT_NAME}_`;

      await sock.sendMessage(chatId, { text }, { quoted: raw });
      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

    } catch (err) {
      console.error("NPM query error:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      if (err.response?.status === 404) {
        await sock.sendMessage(chatId, { text: `❌ NPM Package "${packageName}" not found.` }, { quoted: raw });
      } else {
        await sock.sendMessage(chatId, { text: "❌ Failed to query NPM registry." }, { quoted: raw });
      }
    }
  }
};
