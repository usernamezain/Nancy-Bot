// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Profile Picture URL Fetcher
//  Retrieves and prints high-res or preview profile pictures of contacts.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  name: "pfp",
  aliases: ["dp", "profilepic", "getpfp", "getdp"],
  category: "utility",
  description: "Get the profile picture url of a user or group.",
  usage: ".pfp [@user / group JID / reply]",
  example: ".pfp",

  ownerOnly: false,
  groupOnly: false,
  privateOnly: false,

  async execute(sock, msg, args, config, db, settings) {
    const { chatId, raw, quoted } = msg;

    let targetJid = null;
    let label = "";

    // Parse target JID
    if (quoted?.participant) {
      targetJid = quoted.participant;
      label = `User (replied)`;
    } else if (args[0] && args[0].includes("@")) {
      targetJid = args[0].trim();
      label = `JID: ${args[0]}`;
    } else if (msg.isGroup && (!args[0] || args[0] === "group")) {
      targetJid = chatId;
      label = "This Group";
    } else {
      targetJid = msg.sender;
      label = "You";
    }

    try {
      await sock.sendMessage(chatId, { react: { text: "🔍", key: raw.key } });

      let ppUrl = null;
      // Try high-resolution image first
      try {
        ppUrl = await sock.profilePictureUrl(targetJid, "image");
      } catch {
        // Fallback to low-resolution preview
        try {
          ppUrl = await sock.profilePictureUrl(targetJid, "preview");
        } catch {
          ppUrl = null;
        }
      }

      if (!ppUrl) {
        await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
        return sock.sendMessage(chatId, {
          text: `❌ No profile picture found for *${label}*\n\n_They may have set privacy to 'Nobody' or restricted it._`
        }, { quoted: raw });
      }

      await sock.sendMessage(chatId, {
        image: { url: ppUrl },
        caption: `🖼️ *Profile Picture*\n👤 *${label}*\n\n_JID:_ \`${targetJid}\``
      }, { quoted: raw });

      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });

    } catch (err) {
      console.error("[pfp] Error:", err.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
      await sock.sendMessage(chatId, {
        text: `❌ Failed to fetch profile picture.\n_${err.message}_`
      }, { quoted: raw });
    }
  }
};
