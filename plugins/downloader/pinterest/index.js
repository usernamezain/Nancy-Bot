// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Pinterest Downloader
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "pinterest",
  aliases: ["pin", "pindl"],
  category: "downloader",
  description: "Download Pinterest images and videos.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url) return sock.sendMessage(from, { text: "❌ Please provide a Pinterest URL.\n\n*Usage:* `.pinterest <url>`" }, { quoted: raw });

    const loadingMsg = await sock.sendMessage(from, { text: "📌 *Fetching Pinterest Media...*" }, { quoted: raw });

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/pinterestv4?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (data.status !== 200 || !data.result) throw new Error("API Error");

      const result = data.result;
      const bestMedia = result.medias?.sort((a, b) => parseInt(b.quality || 0) - parseInt(a.quality || 0))[0] || result;

      const caption = `✅ *Pinterest Downloaded*\n\n📌 *Title:* ${result.title || "No Title"}\n\n_Downloaded via ${config.BOT_NAME}_`;

      await sock.sendMessage(from, { text: "✅ *Media Found!* Sending...", edit: loadingMsg.key });
      await sock.sendMessage(from, { react: { text: "📌", key: raw.key } });

      const mediaUrl = bestMedia.url || bestMedia.download_url;
      const type = (bestMedia.extension === "mp4" || bestMedia.type === "video") ? "video" : "image";

      await sock.sendMessage(from, {
        [type]: { url: mediaUrl },
        caption
      }, { quoted: raw });

    } catch (e) {
      await sock.sendMessage(from, { text: "❌ Failed to download Pinterest media.", edit: loadingMsg.key });
    }
  }
};
