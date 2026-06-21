// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Universal Downloader (.ud)
//  Uses the free AHM7xMakki Universal Downloader API to download media from
//  YouTube, TikTok, Instagram, Facebook, Reddit, Twitter, and more.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
  name: "ud",
  aliases: ["alldl", "universal", "download"],
  category: "downloader",
  description: "Universal Downloader for 11+ platforms (YouTube, TikTok, IG, FB, Twitter/X, Reddit, etc.)",
  usage: ".ud <url>",
  example: ".ud https://www.instagram.com/p/C2Uo9r9BLnF/",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];

    if (!url) {
      return sock.sendMessage(from, { 
        text: "❌ Please provide a supported video/media URL.\n\n*Usage:* `.ud <url>`\n*Supported:* YouTube, TikTok, Instagram, Facebook, Twitter/X, Reddit, Snapchat, CapCut, SoundCloud." 
      }, { quoted: raw });
    }

    const react = async (emoji) => {
      await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
    };

    await react("⏳");
    const loadingMsg = await sock.sendMessage(from, { text: "📥 *Querying Universal Downloader API...*" }, { quoted: raw });

    try {
      const baseApi = process.env.AHM7XMAKKI_API_BASE || "https://ahm7xmakki.com/api";
      const apiUrl = `${baseApi}/alldl?url=${encodeURIComponent(url)}`;

      // Perform a HEAD/GET request first to check the content type
      const response = await axios.get(apiUrl, { 
        timeout: 60000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
        }
      });

      const contentType = response.headers["content-type"] || "";
      let downloadUrl = null;
      let title = "Universal Media";
      let isVideo = true;

      // 1. If API returns JSON data
      if (contentType.includes("application/json") || typeof response.data === "object") {
        const data = response.data;
        
        // Extract properties adaptively
        downloadUrl = data.videoUrl || data.result?.videoUrl || data.result?.downloadUrl || data.downloadUrl || data.url || data.result?.url;
        title = data.title || data.result?.title || title;

        // Fallbacks for audio
        if (!downloadUrl && (data.audioUrl || data.result?.audioUrl)) {
          downloadUrl = data.audioUrl || data.result?.audioUrl;
          isVideo = false;
        }

        // Support for image/photo structures if any
        const imageUrl = data.imageUrl || data.result?.imageUrl || data.image || data.result?.image;
        if (!downloadUrl && imageUrl) {
          downloadUrl = imageUrl;
          isVideo = false;
        }
      } else {
        // 2. If it returns binary stream or redirect
        downloadUrl = apiUrl;
      }

      if (!downloadUrl) {
        throw new Error("No download link returned by the API.");
      }

      await sock.sendMessage(from, { text: "✅ *Media Found!* Downloading & sending...", edit: loadingMsg.key });
      await react("🎬");

      if (isVideo) {
        await sock.sendMessage(from, {
          video: { url: downloadUrl },
          caption: `✅ *Download Successful*\n\n📌 *Title:* ${title}\n\n_Downloaded via ${config.BOT_NAME}_`
        }, { quoted: raw });
      } else {
        // Check if it is an audio file or image
        if (downloadUrl.includes(".mp3") || downloadUrl.includes("audio") || !isVideo) {
          await sock.sendMessage(from, {
            audio: { url: downloadUrl },
            mimetype: "audio/mpeg",
            fileName: `${title}.mp3`
          }, { quoted: raw });
        } else {
          await sock.sendMessage(from, {
            image: { url: downloadUrl },
            caption: `✅ *Image Download*\n\n📌 *Title:* ${title}\n\n_Downloaded via ${config.BOT_NAME}_`
          }, { quoted: raw });
        }
      }

      await react("✅");

    } catch (error) {
      console.error("Universal Downloader Error:", error.message);
      await react("❌");
      await sock.sendMessage(from, { 
        text: `❌ *Universal Downloader Failed:* We couldn't retrieve the media for that link. Please check if the URL is valid and public.` 
      }, { quoted: raw });
    }
  }
};
