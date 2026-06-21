// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — TikTok Downloader (No Watermark)
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "tiktok",
  aliases: ["tt", "ttdl", "tiktoknowm"],
  category: "downloader",
  description: "Download TikTok videos without watermark.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url) return sock.sendMessage(from, { text: "❌ Please provide a TikTok URL.\n\n*Usage:* `.tiktok <url>`" }, { quoted: raw });

    const loadingMsg = await sock.sendMessage(from, { text: "📥 *Fetching TikTok Video...*" }, { quoted: raw });
    const frames = ["⏳ [■□□□□□□□□□]", "⏳ [■■■□□□□□□□]", "⏳ [■■■■■■□□□□]", "⏳ [■■■■■■■■■□]", "✅ *Success!*"];

    const animate = async () => {
      for (let i = 0; i < frames.length - 1; i++) {
        await new Promise(r => setTimeout(r, 300));
        await sock.sendMessage(from, { text: frames[i], edit: loadingMsg.key });
      }
    };
    animate();

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/tiktokdlv4?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (!data || data.status !== 200 || !data.result) throw new Error("Invalid API response");

      const result = data.result;
      const videoUrl = result.video_nowm || result.video_hd || result.videoUrl;

      const caption = `*乂 TIKTOK DOWNLOADER 乂*\n\n` +
        `👤 *Username:* ${result.username || "Unknown"}\n` +
        `📝 *Title:* ${result.title || "No Title"}\n` +
        `🕒 *Duration:* ${result.duration || "N/A"}s\n\n` +
        `_Downloaded via ${config.BOT_NAME}_`;

      await sock.sendMessage(from, { text: "✅ *Video Found!* Sending...", edit: loadingMsg.key });
      await sock.sendMessage(from, { react: { text: "🎬", key: raw.key } });
      await sock.sendMessage(from, { video: { url: videoUrl }, caption }, { quoted: raw });

    } catch (error) {
      await sock.sendMessage(from, { text: "❌ Failed to download TikTok video. Ensure the link is valid.", edit: loadingMsg.key });
    }
  }
};
