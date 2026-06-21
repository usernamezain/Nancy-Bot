// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Pinterest Downloader (API-Free Fallback)
//  Uses the AHM7xMakki Universal Downloader API to extract Pinterest media.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "pinterest",
  aliases: ["pin", "pindl"],
  category: "downloader",
  description: "Download Pinterest images and videos.",
  usage: ".pinterest <url>",
  example: ".pinterest https://www.pinterest.com/pin/124552745935749321/",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];

    if (!url) {
      return sock.sendMessage(from, { text: "❌ Please provide a Pinterest URL.\n\n*Usage:* `.pinterest <url>`" }, { quoted: raw });
    }

    const react = async (emoji) => {
      await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
    };

    await react("⏳");
    const loadingMsg = await sock.sendMessage(from, { text: "📌 *Fetching Pinterest media details...*" }, { quoted: raw });

    try {
      const baseApi = process.env.AHM7XMAKKI_API_BASE || "https://ahm7xmakki.com/api";
      const { data } = await axios.get(`${baseApi}/alldl?url=${encodeURIComponent(url)}`, { timeout: 60000 });

      const downloadUrl = data.videoUrl || data.result?.videoUrl || data.result?.downloadUrl || data.downloadUrl || data.url || data.result?.url || data.imageUrl || data.result?.imageUrl || data.image;
      
      if (!downloadUrl) {
        throw new Error("No download link returned.");
      }

      await sock.sendMessage(from, { text: "✅ *Media Found!* Sending...", edit: loadingMsg.key });
      await react("📌");

      const isVideo = downloadUrl.includes(".mp4") || data.videoUrl || data.result?.videoUrl;
      const type = isVideo ? "video" : "image";
      const caption = `✅ *Pinterest Download*\n\n_Downloaded via ${config.BOT_NAME}_`;

      await sock.sendMessage(from, {
        [type]: { url: downloadUrl },
        caption
      }, { quoted: raw });

      await react("✅");

    } catch (e) {
      console.error("Pinterest Downloader Error:", e.message);
      await react("❌");
      await sock.sendMessage(from, { text: "❌ Failed to download Pinterest media. Ensure the link is valid and public." }, { quoted: raw });
    }
  }
};
