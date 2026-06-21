// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Instagram Downloader
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "instagram",
  aliases: ["ig", "igdl", "reels", "insta"],
  category: "downloader",
  description: "Download Instagram Reels and Videos.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url) return sock.sendMessage(from, { text: "❌ Please provide an Instagram URL.\n\n*Usage:* `.instagram <url>`" }, { quoted: raw });

    const loadingMsg = await sock.sendMessage(from, { text: "📸 *Fetching Instagram Media...*" }, { quoted: raw });
    const frames = ["📸 [□□□□□□□□□□]", "📸 [■■■□□□□□□□]", "📸 [■■■■■■□□□□]", "📸 [■■■■■■■■■□]", "✅ *Success!*"];

    const animate = async () => {
      for (let i = 0; i < frames.length - 1; i++) {
        await new Promise(r => setTimeout(r, 300));
        await sock.sendMessage(from, { text: frames[i], edit: loadingMsg.key });
      }
    };
    animate();

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/instadlv2?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (!data || data.status !== 200 || !data.result) throw new Error("Invalid API response");

      const result = data.result;
      const downloadUrl = result.download_url;

      const caption = `*乂 INSTAGRAM DOWNLOADER 乂*\n\n` +
        `📦 *File:* ${result.filename || "instagram_media"}\n\n` +
        `_Downloaded via ${config.BOT_NAME}_`;

      await sock.sendMessage(from, { text: "✅ *Media Found!* Sending...", edit: loadingMsg.key });
      await sock.sendMessage(from, { react: { text: "📸", key: raw.key } });

      const isVideo = downloadUrl.toLowerCase().includes(".mp4") || (result.type === "video");
      await sock.sendMessage(from, {
        [isVideo ? "video" : "image"]: { url: downloadUrl },
        caption
      }, { quoted: raw });

    } catch (error) {
      await sock.sendMessage(from, { text: "❌ Failed to download Instagram media. Make sure the link is public.", edit: loadingMsg.key });
    }
  }
};
