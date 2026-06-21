// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — YouTube Downloader (ytmp4 + ytmp3)
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = [
  {
    name: "ytmp4",
    aliases: ["ytv", "ytvideo", "yt"],
    category: "downloader",
    description: "Download YouTube videos (720p).",
    async execute(sock, m, args, config) {
      const from = m.chatId || m.raw?.key?.remoteJid;
      const raw = m.raw || m;
      const url = args[0];
      if (!url) return sock.sendMessage(from, { text: "❌ Please provide a YouTube URL.\n\n*Usage:* `.ytmp4 <url>`" }, { quoted: raw });

      const loadingMsg = await sock.sendMessage(from, { text: "🎬 *Processing YouTube Video...*" }, { quoted: raw });

      try {
        const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/ytmp4?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}&quality=720p`, { timeout: 60000 });

        if (data.status !== 200 || !data.result) throw new Error("API Error");

        const result = data.result;
        await sock.sendMessage(from, { text: "✅ *Download Ready!* Sending video...", edit: loadingMsg.key });

        await sock.sendMessage(from, {
          video: { url: result.download_url },
          caption: `✅ *YouTube MP4*\n\n📌 *Title:* ${result.title}\n📊 *Quality:* ${result.quality || "720p"}\n\n_Downloaded via ${config.BOT_NAME}_`
        }, { quoted: raw });
      } catch (e) {
        await sock.sendMessage(from, { text: "❌ Failed to download YouTube video. Check the URL and try again.", edit: loadingMsg.key });
      }
    }
  },
  {
    name: "ytmp3",
    aliases: ["yta", "ytaudio", "ytsong"],
    category: "downloader",
    description: "Download YouTube audio as MP3 (128kbps).",
    async execute(sock, m, args, config) {
      const from = m.chatId || m.raw?.key?.remoteJid;
      const raw = m.raw || m;
      const url = args[0];
      if (!url) return sock.sendMessage(from, { text: "❌ Please provide a YouTube URL.\n\n*Usage:* `.ytmp3 <url>`" }, { quoted: raw });

      const loadingMsg = await sock.sendMessage(from, { text: "🎵 *Extracting YouTube Audio...*" }, { quoted: raw });

      try {
        const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/ytmp3?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}&quality=128kbps`, { timeout: 60000 });

        if (data.status !== 200 || !data.result) throw new Error("API Error");

        const result = data.result;
        await sock.sendMessage(from, { text: "✅ *Audio Ready!* Sending MP3...", edit: loadingMsg.key });

        await sock.sendMessage(from, {
          audio: { url: result.download_url },
          mimetype: "audio/mpeg",
          fileName: `${result.title || "audio"}.mp3`
        }, { quoted: raw });
      } catch (e) {
        await sock.sendMessage(from, { text: "❌ Failed to extract audio. Check the URL and try again.", edit: loadingMsg.key });
      }
    }
  }
];
