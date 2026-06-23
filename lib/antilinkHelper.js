// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Anti-Link Processor Helper
//  Detects links in groups, deletes them, alerts admins, warns users, and kicks.
// ─────────────────────────────────────────────────────────────────────────────

const fs = require("fs-extra");
const path = require("path");
const config = require("../config");

const antilinkPath = path.join(process.cwd(), "data", "antilink.json");

// In-memory cache for user link warnings: groupJid:userJid -> count
const warnings = new Map();

/**
 * Checks incoming message for links, notifies admins, deletes message, warns user, and kicks if limit reached.
 * @param {import("@whiskeysockets/baileys").WASocket} sock 
 * @param {import("@whiskeysockets/baileys").proto.IWebMessageInfo} m 
 * @param {string} body Message text content
 * @param {boolean} isOwner Whether the sender is the bot owner
 * @returns {Promise<boolean>} True if message was deleted/handled (stops further execution in handler)
 */
async function handleIncomingAntilink(sock, m, body, isOwner) {
  const from = m.key.remoteJid;
  const isGroup = from.endsWith("@g.us");
  if (!isGroup) return false;

  const sender = m.key.participant || from;
  const senderNumber = sender.split("@")[0];

  // 1. Check if antilink is enabled for this group
  if (!fs.existsSync(antilinkPath)) return false;
  let enabledGroups = [];
  try {
    enabledGroups = await fs.readJson(antilinkPath);
  } catch {
    return false;
  }
  if (!enabledGroups.includes(from)) return false;

  // 2. Check if text contains a link
  const linkRegex = /https?:\/\/[^\s]+|www\.[^\s]+/i;
  if (!linkRegex.test(body)) return false;

  // 3. Admin & Owner bypass: Admins and the bot owner are allowed to post links
  let groupMetadata;
  try {
    groupMetadata = await sock.groupMetadata(from);
  } catch {
    return false;
  }

  const participant = groupMetadata.participants.find(p => p.id === sender);
  const isAdmin = participant?.admin === "admin" || participant?.admin === "superadmin" || isOwner;
  if (isAdmin) return false; // Allowed to send links

  // 4. Resolve Bot's permissions
  const botJid = sock.user.id.split(":")[0] + "@s.whatsapp.net";
  const botParticipant = groupMetadata.participants.find(p => p.id === botJid);
  const isBotAdmin = botParticipant?.admin === "admin" || botParticipant?.admin === "superadmin";

  // 5. Gather group admins to mention
  const admins = groupMetadata.participants
    .filter(p => p.admin === "admin" || p.admin === "superadmin")
    .map(p => p.id);

  // Send admin notification
  const adminAlertText = `⚠️ *Link Detected in Group!*\n\n• *User:* @${senderNumber}\n• *Link:* ${body.slice(0, 100)}\n\n_Alerting all group admins._`;
  await sock.sendMessage(from, { 
    text: adminAlertText, 
    mentions: [sender, ...admins] 
  });

  // If bot is not admin, it cannot delete messages or kick, just print warnings without action
  if (!isBotAdmin) {
    await sock.sendMessage(from, { 
      text: `⚠️ *Warning:* @${senderNumber}, links are not allowed here! (Make the bot admin to enable automatic deletion & kicks).`,
      mentions: [sender]
    });
    return false;
  }

  // 6. Delete message and warning increment flow
  try {
    // Delete link message
    await sock.sendMessage(from, { delete: m.key });

    // Warning Tracker
    const warnKey = `${from}:${sender}`;
    const currentWarns = (warnings.get(warnKey) || 0) + 1;
    warnings.set(warnKey, currentWarns);

    if (currentWarns >= 3) {
      // Kick user on 3rd warning
      await sock.sendMessage(from, { 
        text: `🚫 @${senderNumber} has been kicked from the group for sending links repeatedly (3/3 warnings reached).`,
        mentions: [sender]
      });
      await sock.groupParticipantsUpdate(from, [sender], "remove");
      warnings.delete(warnKey); // Reset warnings
    } else {
      // Send warning alert
      await sock.sendMessage(from, { 
        text: `⚠️ *Link Deleted!* @${senderNumber}, external links are prohibited in this group.\n\n• *Warnings:* ${currentWarns}/3`,
        mentions: [sender]
      });
    }
    return true; // Handled successfully (halts handler execution)
  } catch (err) {
    console.error("[antilink] Failed to delete or warn/kick:", err.message);
  }

  return false;
}

module.exports = {
  handleIncomingAntilink
};
