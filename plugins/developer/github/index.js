// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — GitHub Search
//  Searches public profiles and repositories using the official keyless GitHub API.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
  name: "github",
  aliases: ["git", "gh", "repo"],
  category: "developer",
  description: "Search for a public GitHub user or repository info.",
  usage: ".github <username> or .github <username>/<repo>",
  example: ".github usernamezain",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw } = msg;
    const query = args[0]?.trim();

    if (!query) {
      return sock.sendMessage(chatId, {
        text: `🐙 *GitHub Info Lookup*\n\n` +
              `*Usage:*\n` +
              `• \`${config.PREFIX}github <username>\` (Stalk profile)\n` +
              `• \`${config.PREFIX}github <username>/<repo>\` (Inspect repository)\n\n` +
              `*Example:* \`${config.PREFIX}github usernamezain/Nancy-Bot\``
      }, { quoted: raw });
    }

    await sock.sendMessage(chatId, { react: { text: "🔍", key: raw.key } });

    try {
      let text = "";
      let avatarUrl = "";

      if (query.includes("/")) {
        // 📁 Repository Lookup
        const { data } = await axios.get(`https://api.github.com/repos/${query}`, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });

        text = `*乂 GITHUB REPOSITORY 乂*\n\n` +
               `📛 *Name:* ${data.name}\n` +
               `👤 *Owner:* ${data.owner.login}\n` +
               `📝 *Desc:* ${data.description || "No description provided."}\n` +
               `⭐ *Stars:* ${data.stargazers_count.toLocaleString()}\n` +
               `🍴 *Forks:* ${data.forks_count.toLocaleString()}\n` +
               `👀 *Watchers:* ${data.watchers_count.toLocaleString()}\n` +
               `🕒 *Created:* ${moment(data.created_at).format("DD/MM/YYYY")}\n` +
               `🔄 *Updated:* ${moment(data.updated_at).format("DD/MM/YYYY")}\n\n` +
               `🔗 *URL:* ${data.html_url}\n\n` +
               `— _Powered by ${config.BOT_NAME}_`;

        avatarUrl = data.owner.avatar_url;
      } else {
        // 👤 Profile Lookup
        const { data } = await axios.get(`https://api.github.com/users/${query}`, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });

        text = `*乂 GITHUB PROFILE 乂*\n\n` +
               `👤 *Username:* ${data.login}\n` +
               `📛 *Name:* ${data.name || "N/A"}\n` +
               `🏢 *Company:* ${data.company || "N/A"}\n` +
               `📍 *Location:* ${data.location || "N/A"}\n` +
               `📝 *Bio:* ${data.bio || "No bio provided."}\n` +
               `📦 *Public Repos:* ${data.public_repos}\n` +
               `👥 *Followers:* ${data.followers.toLocaleString()}\n` +
               `➡ *Following:* ${data.following.toLocaleString()}\n` +
               `🕒 *Joined:* ${moment(data.created_at).format("DD/MM/YYYY")}\n\n` +
               `🔗 *Profile:* ${data.html_url}\n\n` +
               `— _Powered by ${config.BOT_NAME}_`;

        avatarUrl = data.avatar_url;
      }

      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

      if (avatarUrl) {
        await sock.sendMessage(chatId, {
          image: { url: avatarUrl },
          caption: text
        }, { quoted: raw });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: raw });
      }

    } catch (err) {
      console.error("GitHub API search error:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      if (err.response?.status === 404) {
        await sock.sendMessage(chatId, { text: `❌ GitHub profile or repository "${query}" not found.` }, { quoted: raw });
      } else {
        await sock.sendMessage(chatId, { text: "❌ Failed to query GitHub API servers." }, { quoted: raw });
      }
    }
  }
};
