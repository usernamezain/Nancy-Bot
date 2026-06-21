// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — SoundCloud Downloader
//  Uses GiftedTech API (free, default key: "gifted")
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "soundcloud",
  aliases: ["scdl", "scdown"],
  category: "downloader",
  description: "Download audio from SoundCloud.",
  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];
    if (!url) return sock.sendMessage(from, { text: "❌ Please provide a SoundCloud URL.\n\n*Usage:* `.soundcloud <url>`" }, { quoted: raw });

    const loadingMsg = await sock.sendMessage(from, { text: "🟠 *Fetching SoundCloud Audio...*" }, { quoted: raw });

    try {
      const { data } = await axios.get(`https://api.giftedtech.co.ke/api/download/soundclouddl?apikey=${config.GIFTED_API_KEY}&url=${encodeURIComponent(url)}`, { timeout: 60000 });

      if (data.status !== 200 || !data.result) throw new Error("API Error");

      const results = Array.isArray(data.result) ? data.result : [data.result];
      const track = results[0];

      await sock.sendMessage(from, { text: `✅ *Track Found!* Sending: ${track.title}`, edit: loadingMsg.key });

      await sock.sendMessage(from, {
        audio: { url: track.download_url },
        mimetype: "audio/mpeg",
        fileName: `${track.title || "track"}.mp3`,
        contextInfo: {
          externalAdReply: {
            title: track.title || "SoundCloud Track",
            body: `Duration: ${track.duration || "N/A"} | Likes: ${track.likes || "N/A"}`,
            thumbnailUrl: track.image,
            sourceUrl: url,
            mediaType: 1,
            showAdAttribution: true
          }
        }
      }, { quoted: raw });

    } catch (e) {
      await sock.sendMessage(from, { text: "❌ Failed to download SoundCloud audio.", edit: loadingMsg.key });
    }
  }
};
