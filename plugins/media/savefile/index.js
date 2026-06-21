// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Save File
//  Downloads and stores replied media payload into local media/ library folder.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");
const { downloadMedia, getCoreMessage } = require("../../../lib/utils");

const mediaDir = path.resolve("media");

module.exports = {
  name: "savefile",
  aliases: ["savemedia", "sv", "save"],
  category: "media",
  description: "Save replied media to the local media folder.",
  usage: ".savefile <filename.ext> (as reply)",
  example: ".savefile cool_image.jpg",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw, quoted } = msg;

    let filename = args.join(" ").trim();

    if (!quoted || !quoted.message) {
      return sock.sendMessage(chatId, { text: "❌ Please reply to an image, video, audio, sticker, or document to save it." }, { quoted: raw });
    }

    const core = getCoreMessage(quoted.message);
    if (!core) {
      return sock.sendMessage(chatId, { text: "❌ The replied message does not contain supported media." }, { quoted: raw });
    }

    const mediaType = core.type;
    const mediaContent = core.content;
    const supportedTypes = ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"];
    
    if (!supportedTypes.includes(mediaType)) {
      return sock.sendMessage(chatId, { text: "❌ The replied message does not contain supported media." }, { quoted: raw });
    }

    // Auto-generate filename if not provided
    if (!filename) {
      const timestamp = Math.floor(Date.now() / 1000);
      let ext = "";
      switch (mediaType) {
        case "imageMessage":
          ext = ".jpg";
          break;
        case "videoMessage":
          ext = ".mp4";
          break;
        case "audioMessage":
          ext = ".mp3";
          break;
        case "stickerMessage":
          ext = ".webp";
          break;
        case "documentMessage":
          filename = mediaContent.fileName || `doc_${timestamp}.bin`;
          break;
      }
      if (!filename && ext) {
        filename = `media_${timestamp}${ext}`;
      }
    } else {
      // If user provided filename but no extension, automatically append the matching one
      if (!path.extname(filename)) {
        let ext = "";
        switch (mediaType) {
          case "imageMessage":
            ext = ".jpg";
            break;
          case "videoMessage":
            ext = ".mp4";
            break;
          case "audioMessage":
            ext = ".mp3";
            break;
          case "stickerMessage":
            ext = ".webp";
            break;
          case "documentMessage":
            ext = path.extname(mediaContent.fileName || "") || ".bin";
            break;
        }
        filename += ext;
      }
    }

    await sock.sendMessage(chatId, { react: { text: "⏳", key: raw.key } });

    try {
      const buffer = await downloadMedia(mediaContent, mediaType.replace("Message", ""));
      const filePath = path.join(mediaDir, filename);
      
      await fs.ensureDir(mediaDir);
      await fs.writeFile(filePath, buffer);

      const stats = await fs.stat(filePath);
      const size = (stats.size / 1024 / 1024).toFixed(2);

      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });
      await sock.sendMessage(chatId, { 
        text: `✅ *Media Saved successfully!*\n\n📄 *Name:* \`${filename}\`\n⚖️ *Size:* ${size} MB\n📍 *Path:* media/${filename}\n\n_Use .sendfile ${filename} to retrieve it later._` 
      }, { quoted: raw });

    } catch (err) {
      console.error("Savefile Command Failure:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(chatId, { text: "❌ Failed to download and save the media." }, { quoted: raw });
    }
  }
};
