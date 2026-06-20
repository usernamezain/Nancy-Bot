// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Tagall / HideTag
//  Allows group admins to mention all members in the group.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = [
  {
    name: "tagall",
    aliases: ["everyone", "all"],
    category: "group",
    description: "Mention all members in the group.",
    usage: ".tagall [message]",
    example: ".tagall Hello everyone!",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw } = msg;

      await sock.sendMessage(chatId, { react: { text: "⏳", key: raw.key } });

      const groupMetadata = await sock.groupMetadata(chatId);
      const participants = groupMetadata.participants;
      const senderAdmin = participants.find(p => p.id === msg.sender)?.admin;

      if (!senderAdmin) {
        await sock.sendMessage(chatId, { react: { text: "❌", key: raw.key } });
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }

      const messageText = args.join(" ") || "Attention Required!";
      let text = `*乂 TAG ALL MEMBERS 乂*\n\n`;
      text += `📢 *Message:* ${messageText}\n\n`;
      
      participants.forEach((p, index) => {
        text += `${index + 1}. @${p.id.split("@")[0]}\n`;
      });
      
      text += `\n_Total: ${participants.length}_`;

      await sock.sendMessage(chatId, { 
        text: text, 
        mentions: participants.map(p => p.id) 
      }, { quoted: raw });

      await sock.sendMessage(chatId, { react: { text: "✅", key: raw.key } });
    }
  },
  {
    name: "tag",
    aliases: ["hidetag", "ghosttag"],
    category: "group",
    description: "Send a message that tags all members hiddenly.",
    usage: ".tag [message] or reply to a message",
    example: ".tag Important update!",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw, quoted } = msg;

      const groupMetadata = await sock.groupMetadata(chatId);
      const participants = groupMetadata.participants;
      const senderAdmin = participants.find(p => p.id === msg.sender)?.admin;

      if (!senderAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }

      let messageText = args.join(" ");
      if (!messageText && quoted) {
        messageText = quoted.text;
      }

      if (!messageText) {
        return sock.sendMessage(chatId, { text: "❌ Please provide a message or reply to one." }, { quoted: raw });
      }

      // Hidden tag (mentions list is populated, but text is normal)
      await sock.sendMessage(chatId, { 
        text: messageText, 
        mentions: participants.map(p => p.id) 
      });
    }
  }
];
