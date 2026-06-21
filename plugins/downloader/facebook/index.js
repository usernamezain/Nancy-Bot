// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Facebook Downloader
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "facebook",
  aliases: ["fb", "fbdl"],
  category: "downloader",
  description: "Download Facebook Reels and Videos.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url) return sock.sendMessage(from, { text: "❌ Please provide a Facebook URL.\n\n*Usage:* `.facebook <url>`" }, { quoted: raw });

    const loadingMsg = await sock.sendMessage(from, { text: "📘 *Fetching Facebook Media...*" }, { quoted: raw });
    const frames = ["🔹 [□□□□□□□□□□]", "🔹 [■■■□□□□□□□]", "🔹 [■■■■■■□□□□]", "🔹 [■■■■■■■■■□]", "✅ *Ready!*"];

    const animate = async () => {
      for (let i = 0; i < frames.length - 1; i++) {
        await new Promise(r => setTimeout(r, 300));
        await sock.sendMessage(from, { text: frames[i], edit: loadingMsg.key });
      }
    };
    animate();

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/facebookv3?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (!data || data.status !== 200 || !data.result) throw new Error("Invalid API response");

      const result = data.result;
      const caption = `*乂 FACEBOOK DOWNLOADER 乂*\n\n` +
        `📦 *File:* ${result.filename || "facebook_video.mp4"}\n\n` +
        `_Downloaded via ${config.BOT_NAME}_`;

      await sock.sendMessage(from, { text: "✅ *Media Found!* Sending video...", edit: loadingMsg.key });
      await sock.sendMessage(from, { react: { text: "🎬", key: raw.key } });
      await sock.sendMessage(from, { video: { url: result.download_url }, caption }, { quoted: raw });

    } catch (error) {
      await sock.sendMessage(from, { text: "❌ Failed to download Facebook video. Check the link and try again.", edit: loadingMsg.key });
    }
  }
};
