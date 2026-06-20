// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Encrypted Note Vault
//  Stores AES-256 encrypted notes in the user's private database.
// ─────────────────────────────────────────────────────────────────────────────

const crypto = require("crypto");

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function encrypt(text, password) {
  const key = crypto.scryptSync(password, "nancy-salt", 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
}

function decrypt(data, password) {
  const [ivHex, encHex] = data.split(":");
  const key = crypto.scryptSync(password, "nancy-salt", 32);
  const iv = Buffer.from(ivHex, "hex");
  const enc = Buffer.from(encHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

module.exports = {
  name: "note",
  aliases: ["notes", "vault"],
  category: "utility",
  description: "Secure, AES-256 encrypted personal notes manager.",
  usage: ".note save <title> <password> <content>",
  example: ".note save secret mypass123 This is a secure note.",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw, fromMe } = msg;

    // Notes can only be run on user's own private sessions by the session owner
    if (!db || !db.UserSetting) {
      return sock.sendMessage(chatId, { text: "❌ This command is only supported inside private paired sessions." }, { quoted: raw });
    }

    const action = args[0]?.toLowerCase();
    const UserSetting = db.UserSetting;

    // Helper functions to interact with database settings
    const getSetting = async (key) => {
      const entry = await UserSetting.findByPk(key);
      return entry ? entry.value : null;
    };
    const setSetting = async (key, value) => {
      await UserSetting.upsert({ key, value });
    };

    const passwordHash = await getSetting("notes_password_hash");
    const notesJson = await getSetting("notes_payload");
    const notes = notesJson ? JSON.parse(notesJson) : {};

    // ── First time setup ──────────────────────────────────────────────────────
    if (!passwordHash && action !== "password") {
      return sock.sendMessage(chatId, {
        text: `🔐 *Note Vault — First Time Setup*\n\n` +
              `You must configure a master password to protect your vault:\n` +
              `\`${config.PREFIX}note password set <yourpassword>\`\n\n` +
              `_Example:_ \`${config.PREFIX}note password set secretPass123\``
      }, { quoted: raw });
    }

    // ── .note save <title> <password> <content> ───────────────────────────────
    if (action === "save" || action === "add") {
      const title = args[1]?.toLowerCase();
      const password = args[2];
      const content = args.slice(3).join(" ");

      if (!title || !password || !content) {
        return sock.sendMessage(chatId, {
          text: `⚠️ *Usage:* \`${config.PREFIX}note save <title> <password> <content>\`\n` +
                `_Example:_ \`${config.PREFIX}note save wifi myPassword SSID:HomeWifiPass\``
        }, { quoted: raw });
      }

      if (hashPassword(password) !== passwordHash) {
        return sock.sendMessage(chatId, { text: "❌ Wrong password. Vault authentication failed." }, { quoted: raw });
      }

      notes[title] = encrypt(content, password);
      await setSetting("notes_payload", JSON.stringify(notes));
      return sock.sendMessage(chatId, {
        text: `✅ *Note saved successfully!*\n🏷️ Title: \`${title}\`\n🔐 AES-256 Encrypted and locked.`
      }, { quoted: raw });
    }

    // ── .note get <title> <password> ─────────────────────────────────────────
    if (action === "get" || action === "read") {
      const title = args[1]?.toLowerCase();
      const password = args[2];

      if (!title || !password) {
        return sock.sendMessage(chatId, {
          text: `⚠️ *Usage:* \`${config.PREFIX}note get <title> <password>\``
        }, { quoted: raw });
      }

      if (hashPassword(password) !== passwordHash) {
        return sock.sendMessage(chatId, { text: "❌ Wrong password. Vault authentication failed." }, { quoted: raw });
      }

      if (!notes[title]) {
        return sock.sendMessage(chatId, { text: `❌ Note not found: \`${title}\`` }, { quoted: raw });
      }

      try {
        const decryptedContent = decrypt(notes[title], password);
        return sock.sendMessage(chatId, {
          text: `📝 *Note Decrypted: ${title}*\n\n${decryptedContent}`
        }, { quoted: raw });
      } catch (err) {
        return sock.sendMessage(chatId, { text: "❌ Decryption failed. Did you supply the correct password?" }, { quoted: raw });
      }
    }

    // ── .note list ────────────────────────────────────────────────────────────
    if (action === "list" || action === "ls") {
      const titles = Object.keys(notes);
      if (!titles.length) {
        return sock.sendMessage(chatId, { text: "📝 *Note Vault is empty. No notes saved yet.*" }, { quoted: raw });
      }

      const lines = ["🔒 *Your Note Vault Listing:*", ""];
      titles.forEach((t, i) => lines.push(`${i + 1}. 📄 \`${t}\``));
      lines.push("");
      lines.push(`_Retrieve using: ${config.PREFIX}note get <title> <password>_`);
      
      return sock.sendMessage(chatId, { text: lines.join("\n") }, { quoted: raw });
    }

    // ── .note del <title> <password> ─────────────────────────────────────────
    if (action === "del" || action === "delete" || action === "remove") {
      const title = args[1]?.toLowerCase();
      const password = args[2];

      if (!title || !password) {
        return sock.sendMessage(chatId, {
          text: `⚠️ *Usage:* \`${config.PREFIX}note del <title> <password>\``
        }, { quoted: raw });
      }

      if (hashPassword(password) !== passwordHash) {
        return sock.sendMessage(chatId, { text: "❌ Wrong password. Vault authentication failed." }, { quoted: raw });
      }

      if (!notes[title]) {
        return sock.sendMessage(chatId, { text: `❌ Note not found: \`${title}\`` }, { quoted: raw });
      }

      delete notes[title];
      await setSetting("notes_payload", JSON.stringify(notes));
      return sock.sendMessage(chatId, { text: `🗑️ *Note successfully deleted:* \`${title}\`` }, { quoted: raw });
    }

    // ── .note password set/change ─────────────────────────────────────────────
    if (action === "password" || action === "passwd") {
      const subAction = args[1]?.toLowerCase();

      if (subAction === "set" && !passwordHash) {
        const newPass = args[2];
        if (!newPass) {
          return sock.sendMessage(chatId, { text: `⚠️ *Usage:* \`${config.PREFIX}note password set <newpassword>\`` }, { quoted: raw });
        }
        await setSetting("notes_password_hash", hashPassword(newPass));
        return sock.sendMessage(chatId, {
          text: `✅ *Master password set successfully!*\n\n🔐 Note vault is now active.\n_Keep this password safe. Notes cannot be recovered without it._`
        }, { quoted: raw });
      }

      if (subAction === "change" || subAction === "update") {
        const oldPass = args[2];
        const newPass = args[3];

        if (!oldPass || !newPass) {
          return sock.sendMessage(chatId, {
            text: `⚠️ *Usage:* \`${config.PREFIX}note password change <oldpassword> <newpassword>\``
          }, { quoted: raw });
        }

        if (hashPassword(oldPass) !== passwordHash) {
          return sock.sendMessage(chatId, { text: "❌ Old password incorrect." }, { quoted: raw });
        }

        // Re-encrypt all notes with new password
        const reEncryptedNotes = {};
        for (const [title, ciphertext] of Object.entries(notes)) {
          try {
            const plain = decrypt(ciphertext, oldPass);
            reEncryptedNotes[title] = encrypt(plain, newPass);
          } catch (e) {
            reEncryptedNotes[title] = ciphertext; // Fallback to avoid data loss
          }
        }

        await setSetting("notes_payload", JSON.stringify(reEncryptedNotes));
        await setSetting("notes_password_hash", hashPassword(newPass));
        return sock.sendMessage(chatId, {
          text: `✅ *Master password changed successfully!*\n🔐 All notes re-encrypted with your new password.`
        }, { quoted: raw });
      }
    }

    // ── Vault Menu ────────────────────────────────────────────────────────────
    const helpLines = [
      "📝 *Nancy Encrypted Note Vault*",
      "",
      `• \`${config.PREFIX}note password set <pass>\`  — Set vault password`,
      `• \`${config.PREFIX}note password change <old> <new>\` — Change password`,
      "",
      `• \`${config.PREFIX}note save <title> <pass> <text>\` — Store a note`,
      `• \`${config.PREFIX}note get <title> <pass>\` — Decrypt and view note`,
      `• \`${config.PREFIX}note list\` — List titles`,
      `• \`${config.PREFIX}note del <title> <pass>\` — Delete note`,
      "",
      "_Notes are secure and stored locally in SQLite._"
    ];
    return sock.sendMessage(chatId, { text: helpLines.join("\n") }, { quoted: raw });
  }
};
