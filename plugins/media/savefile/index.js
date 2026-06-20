// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Save File
//  Downloads and stores replied media payload into local media/ library folder.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");
const { downloadMedia } = require("../../../lib/utils");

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

    const filename = args.join(" ").trim();
    if (!filename) {
      return sock.sendMessage(chatId, { 
        text: `❌ *Filename Required*\n\n*Usage:* Reply to a media message with \`${config.PREFIX}savefile <name.ext>\`\n*Example:* \`${config.PREFIX}savefile photo.jpg\`` 
      }, { quoted: raw });
    }

    if (!quoted || !quoted.message) {
      return sock.sendMessage(chatId, { text: "❌ Please reply to an image, video, audio, or document to save it." }, { quoted: raw });
    }

    const qMsg = quoted.message;
    const mediaType = Object.keys(qMsg)[0];
    const supportedTypes = ["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"];
    
    if (!supportedTypes.includes(mediaType)) {
      return sock.sendMessage(chatId, { text: "❌ The replied message does not contain supported media." }, { quoted: raw });
    }

    await sock.sendMessage(chatId, { react: { text: "⏳", key: raw.key } });

    try {
      const buffer = await downloadMedia(qMsg[mediaType], mediaType.replace("Message", ""));
      const filePath = path.join(mediaDir, filename);
      
      await fs.ensureDir(mediaDir);
      await fs.writeFile(filePath, buffer);

      const stats = await fs.stat(filePath);
      const size = (stats.size / 1024 / 1024).toFixed(2);

      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });
      await sock.sendMessage(chatId, { 
        text: `✅ *Media Saved successfully!*\n\n📄 *Name:* ${filename}\n⚖️ *Size:* ${size} MB\n📍 *Path:* media/${filename}\n\n_Use .sendfile ${filename} to retrieve it later._` 
      }, { quoted: raw });

    } catch (err) {
      console.error("Savefile Command Failure:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(chatId, { text: "❌ Failed to download and save the media." }, { quoted: raw });
    }
  }
};
