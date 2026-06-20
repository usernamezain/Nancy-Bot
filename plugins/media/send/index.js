// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Media Library Tools
//  Allows listing and sending locally stored media library files.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");

const mediaDir = path.resolve("media");

module.exports = [
  {
    name: "listfile",
    aliases: ["files", "medialist", "listmedia"],
    category: "media",
    description: "List all files stored in the local media directory.",
    usage: ".listfile",
    example: ".listfile",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw } = msg;

      await sock.sendMessage(chatId, { react: { text: "⏳", key: raw.key } });

      try {
        await fs.ensureDir(mediaDir);
        const files = await fs.readdir(mediaDir);

        if (files.length === 0) {
          await sock.sendMessage(chatId, { react: { text: "📂", key: raw.key } });
          return sock.sendMessage(chatId, { text: "📂 *The media library folder is empty.*" }, { quoted: raw });
        }

        const lines = ["📂 *Nancy Local Media Files Listing:*", ""];
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const stats = await fs.stat(path.join(mediaDir, file));
          const size = (stats.size / 1024 / 1024).toFixed(2);
          lines.push(`${i + 1}. 📄 \`${file}\` (${size} MB)`);
        }

        lines.push("");
        lines.push(`_Retrieve using: ${config.PREFIX}sendfile <filename>_`);

        await sock.sendMessage(chatId, { text: lines.join("\n") }, { quoted: raw });
        await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

      } catch (err) {
        console.error("Listfile failure:", err.message);
        await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
        await sock.sendMessage(chatId, { text: "❌ Failed to read media directory." }, { quoted: raw });
      }
    }
  },
  {
    name: "sendfile",
    aliases: ["getfile", "file", "sendmedia"],
    category: "media",
    description: "Send a stored file from the local media folder.",
    usage: ".sendfile <filename>",
    example: ".sendfile photo.jpg",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw } = msg;
      const filename = args.join(" ").trim();

      if (!filename) {
        return sock.sendMessage(chatId, { text: `⚠️ *Usage:* \`${config.PREFIX}sendfile <filename>\`\nExample: \`${config.PREFIX}sendfile music.mp3\`` }, { quoted: raw });
      }

      const filePath = path.join(mediaDir, filename);

      if (!fs.existsSync(filePath)) {
        return sock.sendMessage(chatId, { text: `❌ File \`${filename}\` not found in media library.` }, { quoted: raw });
      }

      await sock.sendMessage(chatId, { react: { text: "⏳", key: raw.key } });

      try {
        const fileBuffer = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();

        let payload = {};
        
        if ([".png", ".jpg", ".jpeg"].includes(ext)) {
          payload = { image: fileBuffer, caption: `🖼️ File: \`${filename}\`` };
        } else if ([".mp4", ".mkv"].includes(ext)) {
          payload = { video: fileBuffer, caption: `🎥 File: \`${filename}\`` };
        } else if ([".mp3", ".m4a", ".ogg", ".wav"].includes(ext)) {
          // Send audio. In Baileys: ptt: true = voice note, false = normal audio message
          payload = { audio: fileBuffer, mimetype: "audio/mp4", ptt: false };
        } else if (ext === ".webp") {
          payload = { sticker: fileBuffer };
        } else {
          // Default fallback: send as document attachment
          payload = { 
            document: fileBuffer, 
            mimetype: "application/octet-stream", 
            fileName: filename 
          };
        }

        await sock.sendMessage(chatId, payload, { quoted: raw });
        await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

      } catch (err) {
        console.error("Sendfile command failure:", err.message);
        await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
        await sock.sendMessage(chatId, { text: `❌ Failed to send file: ${err.message}` }, { quoted: raw });
      }
    }
  }
];
