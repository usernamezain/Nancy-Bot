// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — YouTube Downloader (ytmp4 + ytmp3)
//  Uses @distube/ytdl-core to fetch direct video and audio streaming links.
// ─────────────────────────────────────────────────────────────────────────────

const ytdl = require("@distube/ytdl-core");

module.exports = [
  {
    name: "ytmp4",
    aliases: ["ytv", "ytvideo", "yt"],
    category: "downloader",
    description: "Download YouTube videos directly as MP4.",
    async execute(sock, m, args, config) {
      const from = m.chatId || m.raw?.key?.remoteJid;
      const raw = m.raw || m;
      const url = args[0];

      if (!url) {
        return sock.sendMessage(from, { text: "❌ Please provide a YouTube URL.\n\n*Usage:* `.ytmp4 <url>`" }, { quoted: raw });
      }

      const react = async (emoji) => {
        await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
      };

      await react("⏳");
      const loadingMsg = await sock.sendMessage(from, { text: "🎬 *Fetching YouTube Video details...*" }, { quoted: raw });

      try {
        if (!ytdl.validateURL(url)) {
          throw new Error("Invalid YouTube URL");
        }

        const info = await ytdl.getInfo(url);
        
        // Find best pre-muxed mp4 format (contains both audio and video) to avoid merging CPU overhead
        const formats = ytdl.filterFormats(info.formats, "audioandvideo");
        const bestFormat = formats.find(f => f.container === "mp4") || formats[0];

        if (!bestFormat) {
          throw new Error("No compatible MP4 format found.");
        }

        const title = info.videoDetails.title || "YouTube Video";
        const duration = info.videoDetails.lengthSeconds || "0";
        const author = info.videoDetails.author?.name || "Unknown Channel";

        await sock.sendMessage(from, { text: "✅ *Details Retrieved!* Extracting MP4...", edit: loadingMsg.key });
        await react("🎬");

        await sock.sendMessage(from, {
          video: { url: bestFormat.url },
          caption: `✅ *YouTube MP4 Download*\n\n📌 *Title:* ${title}\n👤 *Channel:* ${author}\n⏳ *Duration:* ${Math.floor(duration / 60)}m ${duration % 60}s\n\n_Downloaded via ${config.BOT_NAME}_`
        }, { quoted: raw });

        await react("✅");

      } catch (e) {
        console.error("YouTube MP4 Error:", e.message);
        await react("❌");
        await sock.sendMessage(from, { text: "❌ Failed to download YouTube video. Please check the URL and try again." }, { quoted: raw });
      }
    }
  },
  {
    name: "ytmp3",
    aliases: ["yta", "ytaudio", "ytsong"],
    category: "downloader",
    description: "Download YouTube audio as MP3.",
    async execute(sock, m, args, config) {
      const from = m.chatId || m.raw?.key?.remoteJid;
      const raw = m.raw || m;
      const url = args[0];

      if (!url) {
        return sock.sendMessage(from, { text: "❌ Please provide a YouTube URL.\n\n*Usage:* `.ytmp3 <url>`" }, { quoted: raw });
      }

      const react = async (emoji) => {
        await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
      };

      await react("⏳");
      const loadingMsg = await sock.sendMessage(from, { text: "🎵 *Extracting YouTube Audio...*" }, { quoted: raw });

      try {
        if (!ytdl.validateURL(url)) {
          throw new Error("Invalid YouTube URL");
        }

        const info = await ytdl.getInfo(url);
        const bestAudio = ytdl.chooseFormat(info.formats, { filter: "audioonly", quality: "highestaudio" });

        if (!bestAudio) {
          throw new Error("No compatible audio format found.");
        }

        const title = info.videoDetails.title || "YouTube Audio";
        const author = info.videoDetails.author?.name || "Unknown Channel";

        await sock.sendMessage(from, { text: "✅ *Audio Extracted!* Sending MP3...", edit: loadingMsg.key });
        await react("🎵");

        await sock.sendMessage(from, {
          audio: { url: bestAudio.url },
          mimetype: "audio/mpeg",
          fileName: `${title}.mp3`,
          contextInfo: {
            externalAdReply: {
              title: title,
              body: `Channel: ${author}`,
              thumbnailUrl: info.videoDetails.thumbnails?.[0]?.url || "",
              sourceUrl: url,
              mediaType: 1,
              showAdAttribution: true
            }
          }
        }, { quoted: raw });

        await react("✅");

      } catch (e) {
        console.error("YouTube MP3 Error:", e.message);
        await react("❌");
        await sock.sendMessage(from, { text: "❌ Failed to download YouTube audio. Please check the URL and try again." }, { quoted: raw });
      }
    }
  }
];
