// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Play Command (.play / .song / .music)
//  Searches YouTube for a query, extracts the best match, resolves the direct
//  download stream using btch-downloader, falling back to @distube/ytdl-core.
// ─────────────────────────────────────────────────────────────────────────────

const ytdl = require("@distube/ytdl-core");
const btch = require("btch-downloader");
const { fetchBuffer } = require("../../../lib/utils");

module.exports = {
  name: "play",
  aliases: ["song", "music"],
  category: "downloader",
  description: "Search and download any music/audio track from YouTube.",
  usage: ".play <song_name_or_query>",
  example: ".play alan walker faded",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const query = args.join(" ").trim();

    if (!query) {
      return sock.sendMessage(from, { text: "❌ Please provide a song name or search query.\n\n*Usage:* `.play <song name>`" }, { quoted: raw });
    }

    const react = async (emoji) => {
      await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
    };

    await react("⏳");
    const loadingMsg = await sock.sendMessage(from, { text: `🔍 Searching YouTube for *"${query}"*...` }, { quoted: raw });

    try {
      // 1. Search YouTube for matching video
      const searchRes = await btch.yts(query);
      if (!searchRes || !searchRes.status || !searchRes.result || !searchRes.result.all) {
        throw new Error("No search results returned from YouTube search API.");
      }

      const videos = searchRes.result.all.filter(item => item.type === "video");
      if (videos.length === 0) {
        throw new Error("No videos matching the search query were found.");
      }

      const targetVideo = videos[0];
      const videoUrl = targetVideo.url;
      let title = targetVideo.title || "YouTube Audio";
      let channel = targetVideo.author?.name || "Unknown Channel";
      const duration = targetVideo.timestamp || targetVideo.duration?.timestamp || "0:00";
      let thumbnail = targetVideo.image || targetVideo.thumbnail || "";

      await sock.sendMessage(from, { text: `🎵 *Song found:* _${title}_\n📥 Resolving direct download links...`, edit: loadingMsg.key });
      await react("📥");

      let audioBuffer = null;

      // 2. Try fetching direct MP3 download URL from btch-downloader
      try {
        const downloadRes = await btch.youtube(videoUrl);
        if (downloadRes && downloadRes.status && downloadRes.mp3) {
          audioBuffer = await fetchBuffer(downloadRes.mp3);
          title = downloadRes.title || title;
          channel = downloadRes.author || channel;
          thumbnail = downloadRes.thumbnail || thumbnail;
        }
      } catch (btchErr) {
        console.warn("[play] btch.youtube failed, falling back to ytdl-core:", btchErr.message);
      }

      // 3. Fallback: ytdl-core resolution
      if (!audioBuffer) {
        if (!ytdl.validateURL(videoUrl)) {
          throw new Error("Invalid YouTube URL matched from search.");
        }
        const info = await ytdl.getInfo(videoUrl);
        const bestAudio = ytdl.chooseFormat(info.formats, { filter: "audioonly", quality: "highestaudio" });
        if (!bestAudio) {
          throw new Error("No compatible audio format found via fallback downloader.");
        }
        audioBuffer = await fetchBuffer(bestAudio.url);
        title = info.videoDetails.title || title;
        channel = info.videoDetails.author?.name || channel;
        thumbnail = info.videoDetails.thumbnails?.[0]?.url || thumbnail;
      }

      if (!audioBuffer || audioBuffer.length === 0) {
        throw new Error("Resolved audio file stream is empty.");
      }

      await sock.sendMessage(from, { text: "✅ *Download Ready!* Fetching audio stream and sending MP3...", edit: loadingMsg.key });
      await react("🎵");

      // 4. Send audio document to WhatsApp
      await sock.sendMessage(from, {
        audio: audioBuffer,
        mimetype: "audio/mpeg",
        fileName: `${title}.mp3`,
        contextInfo: {
          externalAdReply: {
            title: title,
            body: `Channel: ${channel} | Duration: ${duration}`,
            thumbnailUrl: thumbnail,
            sourceUrl: videoUrl,
            mediaType: 1,
            showAdAttribution: true
          }
        }
      }, { quoted: raw });

      await react("✅");
      await sock.sendMessage(from, { delete: loadingMsg.key }).catch(() => {});

    } catch (err) {
      console.error("Play Command Error:", err.message);
      await react("❌");
      await sock.sendMessage(from, { text: `❌ *Download Failed:* ${err.message || "An unexpected error occurred."}`, edit: loadingMsg.key });
    }
  }
};
