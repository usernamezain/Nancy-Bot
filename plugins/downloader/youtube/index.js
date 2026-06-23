// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — YouTube Downloader (ytmp4 + ytmp3)
//  Primary resolver uses keyless btch-downloader for maximum VPS success,
//  falling back to @distube/ytdl-core in case of external stream failures.
// ─────────────────────────────────────────────────────────────────────────────

const ytdl = require("@distube/ytdl-core");
const btch = require("btch-downloader");
const { fetchBuffer } = require("../../../lib/utils");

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
        let videoBuffer = null;
        let title = "YouTube Video";
        let author = "Unknown Channel";
        let durationStr = "";

        // Primary: btch-downloader
        try {
          const downloadRes = await btch.youtube(url);
          if (downloadRes && downloadRes.status && downloadRes.mp4) {
            videoBuffer = await fetchBuffer(downloadRes.mp4);
            title = downloadRes.title || title;
            author = downloadRes.author || author;
          }
        } catch (btchErr) {
          console.warn("[youtube] btch.youtube mp4 failed, falling back to ytdl-core:", btchErr.message);
        }

        // Fallback: ytdl-core
        if (!videoBuffer) {
          if (!ytdl.validateURL(url)) {
            throw new Error("Invalid YouTube URL");
          }
          const info = await ytdl.getInfo(url);
          const formats = ytdl.filterFormats(info.formats, "audioandvideo");
          const bestFormat = formats.find(f => f.container === "mp4") || formats[0];
          if (!bestFormat) {
            throw new Error("No compatible MP4 format found via ytdl-core.");
          }
          videoBuffer = await fetchBuffer(bestFormat.url);
          title = info.videoDetails.title || title;
          author = info.videoDetails.author?.name || author;
          const duration = info.videoDetails.lengthSeconds || 0;
          durationStr = ` | Duration: ${Math.floor(duration / 60)}m ${duration % 60}s`;
        }

        if (!videoBuffer || videoBuffer.length === 0) {
          throw new Error("Downloaded video file is empty.");
        }

        await sock.sendMessage(from, { text: "🎬 *Details Retrieved!* Sending MP4...", edit: loadingMsg.key });
        await react("🎬");

        await sock.sendMessage(from, {
          video: videoBuffer,
          caption: `✅ *YouTube MP4 Download*\n\n📌 *Title:* ${title}\n👤 *Channel:* ${author}${durationStr}\n\n_Downloaded via ${config.BOT_NAME}_`
        }, { quoted: raw });

        await react("✅");
        await sock.sendMessage(from, { delete: loadingMsg.key }).catch(() => {});

      } catch (e) {
        console.error("YouTube MP4 Error:", e.message);
        await react("❌");
        await sock.sendMessage(from, { text: `❌ Failed to download YouTube video. Error: ${e.message}`, edit: loadingMsg.key });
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
        let audioBuffer = null;
        let title = "YouTube Audio";
        let author = "Unknown Channel";
        let thumbnailUrl = "";

        // Primary: btch-downloader
        try {
          const downloadRes = await btch.youtube(url);
          if (downloadRes && downloadRes.status && downloadRes.mp3) {
            audioBuffer = await fetchBuffer(downloadRes.mp3);
            title = downloadRes.title || title;
            author = downloadRes.author || author;
            thumbnailUrl = downloadRes.thumbnail || thumbnailUrl;
          }
        } catch (btchErr) {
          console.warn("[youtube] btch.youtube mp3 failed, falling back to ytdl-core:", btchErr.message);
        }

        // Fallback: ytdl-core
        if (!audioBuffer) {
          if (!ytdl.validateURL(url)) {
            throw new Error("Invalid YouTube URL");
          }
          const info = await ytdl.getInfo(url);
          const bestAudio = ytdl.chooseFormat(info.formats, { filter: "audioonly", quality: "highestaudio" });
          if (!bestAudio) {
            throw new Error("No compatible audio format found.");
          }
          audioBuffer = await fetchBuffer(bestAudio.url);
          title = info.videoDetails.title || title;
          author = info.videoDetails.author?.name || author;
          thumbnailUrl = info.videoDetails.thumbnails?.[0]?.url || thumbnailUrl;
        }

        if (!audioBuffer || audioBuffer.length === 0) {
          throw new Error("Downloaded audio file is empty.");
        }

        await sock.sendMessage(from, { text: "🎵 *Audio Extracted!* Sending MP3...", edit: loadingMsg.key });
        await react("🎵");

        await sock.sendMessage(from, {
          audio: audioBuffer,
          mimetype: "audio/mpeg",
          fileName: `${title}.mp3`,
          contextInfo: {
            externalAdReply: {
              title: title,
              body: `Channel: ${author}`,
              thumbnailUrl: thumbnailUrl,
              sourceUrl: url,
              mediaType: 1,
              showAdAttribution: true
            }
          }
        }, { quoted: raw });

        await react("✅");
        await sock.sendMessage(from, { delete: loadingMsg.key }).catch(() => {});

      } catch (e) {
        console.error("YouTube MP3 Error:", e.message);
        await react("❌");
        await sock.sendMessage(from, { text: `❌ Failed to download YouTube audio. Error: ${e.message}`, edit: loadingMsg.key });
      }
    }
  }
];
