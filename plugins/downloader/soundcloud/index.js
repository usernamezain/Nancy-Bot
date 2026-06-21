// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — SoundCloud Downloader
//  Uses the free AHM7xMakki Universal Downloader API to extract SoundCloud audio.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "soundcloud",
  aliases: ["scdl", "scdown"],
  category: "downloader",
  description: "Download audio tracks from SoundCloud.",
  usage: ".soundcloud <url>",
  example: ".soundcloud https://soundcloud.com/artist/track",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];

    if (!url) {
      return sock.sendMessage(from, { text: "❌ Please provide a SoundCloud URL.\n\n*Usage:* `.soundcloud <url>`" }, { quoted: raw });
    }

    const react = async (emoji) => {
      await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
    };

    await react("⏳");
    const loadingMsg = await sock.sendMessage(from, { text: "🟠 *Fetching SoundCloud audio...*" }, { quoted: raw });

    try {
      const baseApi = process.env.AHM7XMAKKI_API_BASE || "https://ahm7xmakki.com/api";
      const { data } = await axios.get(`${baseApi}/alldl?url=${encodeURIComponent(url)}`, { timeout: 60000 });

      // Extract properties from response
      const downloadUrl = data.audioUrl || data.result?.audioUrl || data.result?.downloadUrl || data.downloadUrl || data.url || data.result?.url;
      const title = data.title || data.result?.title || "SoundCloud Track";
      const thumbnail = data.imageUrl || data.result?.imageUrl || data.image || data.result?.image || "";

      if (!downloadUrl) {
        throw new Error("No download link returned.");
      }

      await sock.sendMessage(from, { text: `✅ *Track Found!* Sending MP3: ${title}`, edit: loadingMsg.key });
      await react("🎵");

      await sock.sendMessage(from, {
        audio: { url: downloadUrl },
        mimetype: "audio/mpeg",
        fileName: `${title}.mp3`,
        contextInfo: {
          externalAdReply: {
            title: title,
            body: "SoundCloud Audio",
            thumbnailUrl: thumbnail,
            sourceUrl: url,
            mediaType: 1,
            showAdAttribution: true
          }
        }
      }, { quoted: raw });

      await react("✅");

    } catch (e) {
      console.error("SoundCloud Downloader Error:", e.message);
      await react("❌");
      await sock.sendMessage(from, { text: "❌ Failed to download SoundCloud audio. Ensure the link is valid and public." }, { quoted: raw });
    }
  }
};
