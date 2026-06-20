// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT PLUGIN — Group Member Operations
//  Provides administrative controls: add, kick, promote, and demote.
// ─────────────────────────────────────────────────────────────────────────────

const { jidNormalizedUser } = require("@whiskeysockets/baileys");

module.exports = [
  {
    name: "kick",
    aliases: ["remove", "banmember"],
    category: "group",
    description: "Remove a member from the group.",
    usage: ".kick @user or reply to their message",
    example: ".kick @user",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw, quoted } = msg;

      const groupMetadata = await sock.groupMetadata(chatId);
      const botId = jidNormalizedUser(sock.user.id);
      const botAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === botId)?.admin;
      const senderAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === jidNormalizedUser(msg.sender))?.admin;

      if (!senderAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }
      if (!botAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Error:* I must be promoted to admin to remove members." }, { quoted: raw });
      }

      let targets = [];
      const mentioned = raw.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if (mentioned.length > 0) {
        targets.push(...mentioned);
      } else if (quoted?.participant) {
        targets.push(quoted.participant);
      }

      if (targets.length === 0) {
        return sock.sendMessage(chatId, { text: "❌ Please mention the user or reply to their message." }, { quoted: raw });
      }

      try {
        await sock.sendMessage(chatId, { react: { text: "👢", key: raw.key } });
        await sock.groupParticipantsUpdate(chatId, targets, "remove");
        await sock.sendMessage(chatId, { text: `✅ Successfully removed ${targets.length} member(s).` }, { quoted: raw });
      } catch (err) {
        console.error("Kick command failure:", err.message);
        await sock.sendMessage(chatId, { text: "❌ Failed to remove member. Verify my permissions." }, { quoted: raw });
      }
    }
  },
  {
    name: "add",
    aliases: ["invite"],
    category: "group",
    description: "Add a member to the group.",
    usage: ".add PHONE",
    example: ".add 923124030056",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw } = msg;

      const groupMetadata = await sock.groupMetadata(chatId);
      const botId = jidNormalizedUser(sock.user.id);
      const botAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === botId)?.admin;
      const senderAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === jidNormalizedUser(msg.sender))?.admin;

      if (!senderAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }
      if (!botAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Error:* I must be promoted to admin to add members." }, { quoted: raw });
      }

      const rawPhone = args[0]?.replace(/[^0-9]/g, "");
      if (!rawPhone) {
        return sock.sendMessage(chatId, { text: `❌ Please specify a phone number.\nExample: \`.add 923124030056\`` }, { quoted: raw });
      }

      const targetJid = `${rawPhone}@s.whatsapp.net`;

      try {
        await sock.sendMessage(chatId, { react: { text: "➕", key: raw.key } });
        const res = await sock.groupParticipantsUpdate(chatId, [targetJid], "add");
        
        if (res[0]?.status === "403") {
          await sock.sendMessage(chatId, { text: "❌ Failed to add. The user has privacy restrictions. Try sending them the group invite link instead." }, { quoted: raw });
        } else {
          await sock.sendMessage(chatId, { text: `✅ User @${rawPhone} added successfully.` }, { quoted: raw });
        }
      } catch (err) {
        console.error("Add command failure:", err.message);
        await sock.sendMessage(chatId, { text: "❌ Failed to add user." }, { quoted: raw });
      }
    }
  },
  {
    name: "promote",
    aliases: ["admin", "makeadmin"],
    category: "group",
    description: "Promote a member to group administrator.",
    usage: ".promote @user or reply to their message",
    example: ".promote @user",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw, quoted } = msg;

      const groupMetadata = await sock.groupMetadata(chatId);
      const botId = jidNormalizedUser(sock.user.id);
      const botAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === botId)?.admin;
      const senderAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === jidNormalizedUser(msg.sender))?.admin;

      if (!senderAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }
      if (!botAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Error:* I must be promoted to admin to modify member roles." }, { quoted: raw });
      }

      let targets = [];
      const mentioned = raw.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if (mentioned.length > 0) {
        targets.push(...mentioned);
      } else if (quoted?.participant) {
        targets.push(quoted.participant);
      }

      if (targets.length === 0) {
        return sock.sendMessage(chatId, { text: "❌ Please mention the user or reply to their message." }, { quoted: raw });
      }

      try {
        await sock.sendMessage(chatId, { react: { text: "⭐", key: raw.key } });
        await sock.groupParticipantsUpdate(chatId, targets, "promote");
        await sock.sendMessage(chatId, { text: `✅ Successfully promoted targets to administrator.` }, { quoted: raw });
      } catch (err) {
        console.error("Promote command failure:", err.message);
        await sock.sendMessage(chatId, { text: "❌ Failed to promote user." }, { quoted: raw });
      }
    }
  },
  {
    name: "demote",
    aliases: ["unadmin"],
    category: "group",
    description: "Demote an administrator back to group member.",
    usage: ".demote @user or reply to their message",
    example: ".demote @user",

    ownerOnly: false,
    groupOnly: true,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
      const { chatId, raw, quoted } = msg;

      const groupMetadata = await sock.groupMetadata(chatId);
      const botId = jidNormalizedUser(sock.user.id);
      const botAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === botId)?.admin;
      const senderAdmin = groupMetadata.participants.find(p => jidNormalizedUser(p.id) === jidNormalizedUser(msg.sender))?.admin;

      if (!senderAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Access Denied:* Only group admins can use this command." }, { quoted: raw });
      }
      if (!botAdmin) {
        return sock.sendMessage(chatId, { text: "❌ *Error:* I must be promoted to admin to modify member roles." }, { quoted: raw });
      }

      let targets = [];
      const mentioned = raw.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      if (mentioned.length > 0) {
        targets.push(...mentioned);
      } else if (quoted?.participant) {
        targets.push(quoted.participant);
      }

      if (targets.length === 0) {
        return sock.sendMessage(chatId, { text: "❌ Please mention the admin or reply to their message." }, { quoted: raw });
      }

      try {
        await sock.sendMessage(chatId, { react: { text: "📉", key: raw.key } });
        await sock.groupParticipantsUpdate(chatId, targets, "demote");
        await sock.sendMessage(chatId, { text: `✅ Successfully demoted targets to standard member.` }, { quoted: raw });
      } catch (err) {
        console.error("Demote command failure:", err.message);
        await sock.sendMessage(chatId, { text: "❌ Failed to demote user." }, { quoted: raw });
      }
    }
  }
];
