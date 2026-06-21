// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Spotify Downloader
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "spotify",
  aliases: ["spotifydl", "song", "sp"],
  category: "downloader",
  description: "Download songs from Spotify.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url || !url.includes("spotify.com")) {
      return sock.sendMessage(from, { text: "❌ Please provide a valid Spotify track URL.\n\n*Usage:* `.spotify <url>`" }, { quoted: raw });
    }

    const loadingMsg = await sock.sendMessage(from, { text: "🎧 *Fetching Spotify Track...*" }, { quoted: raw });

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/spotifydlv4?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (data.status !== 200 || !data.result) throw new Error("API Error");

      const result = data.result;
      await sock.sendMessage(from, { text: "✅ *Track Found!* Sending audio...", edit: loadingMsg.key });

      await sock.sendMessage(from, {
        audio: { url: result.download_url },
        mimetype: "audio/mpeg",
        fileName: `${result.title || "track"} - ${result.artist || "Unknown"}.mp3`,
        contextInfo: {
          externalAdReply: {
            title: result.title || "Spotify Track",
            body: `Artist: ${result.artist || "Unknown"}`,
            thumbnailUrl: result.thumbnail,
            sourceUrl: url,
            mediaType: 1,
            showAdAttribution: true
          }
        }
      }, { quoted: raw });

    } catch (e) {
      await sock.sendMessage(from, { text: "❌ Failed to download Spotify track. Make sure the link is a single track.", edit: loadingMsg.key });
    }
  }
};
