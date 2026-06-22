// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Spotify Downloader (API-Free)
//  Retrieves track details from Spotify oEmbed, scrapes YouTube for matching
//  audio, and downloads/streams the audio as an MP3 via @distube/ytdl-core.
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");
const ytdl = require("@distube/ytdl-core");
const { fetchBuffer } = require("../../../lib/utils");

module.exports = {
  name: "spotify",
  aliases: ["spotifydl", "song", "sp"],
  category: "downloader",
  description: "Download songs from Spotify without API keys.",
  usage: ".spotify <url>",
  example: ".spotify https://open.spotify.com/track/0VjIjW4GlUZC72ZCmscT7P",

  async execute(sock, m, args, config) {
    const from = m.chatId || m.raw?.key?.remoteJid;
    const raw = m.raw || m;
    const url = args[0];

    if (!url || !url.includes("spotify.com")) {
      return sock.sendMessage(from, { text: "❌ Please provide a valid Spotify track URL.\n\n*Usage:* `.spotify <url>`" }, { quoted: raw });
    }

    const react = async (emoji) => {
      await sock.sendMessage(from, { react: { text: emoji, key: raw.key } }).catch(() => {});
    };

    await react("⏳");
    const loadingMsg = await sock.sendMessage(from, { text: "🎧 *Fetching Spotify metadata...*" }, { quoted: raw });

    try {
      // 1. Fetch metadata via Spotify oEmbed (100% free and no auth required)
      const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`;
      const { data: oembedData } = await axios.get(oembedUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
        }
      });

      if (!oembedData || !oembedData.title) {
        throw new Error("Failed to parse Spotify oEmbed metadata.");
      }

      const trackTitle = oembedData.title;
      const artistName = oembedData.author_name || "Unknown Artist";
      const thumbnailUrl = oembedData.thumbnail_url || "";
      const searchQuery = `${trackTitle} - ${artistName} audio`;

      await sock.sendMessage(from, { text: `🔍 *Metadata found:* _${trackTitle}_ by _${artistName}_\n🔎 Searching audio match on YouTube...`, edit: loadingMsg.key });
      await react("🔍");

      // 2. Scrape YouTube search results for the song
      const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
      const { data: ytSearchHtml } = await axios.get(youtubeSearchUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
      });

      const videoIdMatch = ytSearchHtml.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
      const videoId = videoIdMatch ? videoIdMatch[1] : null;

      if (!videoId) {
        throw new Error("Could not find a matching video on YouTube.");
      }

      const youtubeTrackUrl = `https://www.youtube.com/watch?v=${videoId}`;
      await sock.sendMessage(from, { text: `🎵 *Audio match found!* Downloading track...`, edit: loadingMsg.key });
      await react("📥");

      // 3. Extract best audio stream using @distube/ytdl-core
      const info = await ytdl.getInfo(youtubeTrackUrl);
      const bestAudio = ytdl.chooseFormat(info.formats, { filter: "audioonly", quality: "highestaudio" });

      if (!bestAudio) {
        throw new Error("No download link found for audio stream.");
      }

      await sock.sendMessage(from, { text: "✅ *Audio downloaded!* Sending MP3...", edit: loadingMsg.key });
      await react("🎵");

      const audioBuffer = await fetchBuffer(bestAudio.url);

      // 4. Send audio file to WhatsApp
      await sock.sendMessage(from, {
        audio: audioBuffer,
        mimetype: "audio/mpeg",
        fileName: `${trackTitle} - ${artistName}.mp3`,
        contextInfo: {
          externalAdReply: {
            title: trackTitle,
            body: `Artist: ${artistName}`,
            thumbnailUrl: thumbnailUrl,
            sourceUrl: url,
            mediaType: 1,
            showAdAttribution: true
          }
        }
      }, { quoted: raw });

      await react("✅");

    } catch (error) {
      console.error("Spotify Downloader Error:", error.message);
      await react("❌");
      await sock.sendMessage(from, { 
        text: `❌ *Spotify Download Failed:* We couldn't download this song. Ensure the link is public and refers to a single track.` 
      }, { quoted: raw });
    }
  }
};
