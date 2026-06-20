// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Plugin Template
//  Copy this file to: plugins/CATEGORY/PLUGINNAME/index.js
//  Then fill in the fields below.
//  The plugin loader scans all subdirectories automatically.
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
    // ── Identity ─────────────────────────────────────────────────────────────
    name: 'pluginname',           // Primary command (e.g. 'sticker', 'ping', 'ai')
    aliases: ['alias1', 'alias2'], // Alternative command names (can be empty [])
    category: 'utility',           // Folder category: utility, downloader, fun, group, media, search, owner
    description: 'What this plugin does in one line.',

    // ── Access Control ────────────────────────────────────────────────────────
    ownerOnly: false,    // true = only 923124030056 can use this
    groupOnly: false,    // true = only works in group chats
    privateOnly: false,  // true = only works in private chats

    // ── Usage ─────────────────────────────────────────────────────────────────
    usage: '.pluginname [args]',
    example: '.pluginname hello world',

    // ── Execute ───────────────────────────────────────────────────────────────
    // sock     — Baileys socket for this user's session
    // msg      — Normalized message object (see handler/UserHandler.js)
    // args     — Array of words after the command (e.g. ['hello', 'world'])
    // config   — config.js values
    // db       — This user's personal Sequelize DB instance
    // settings — Current settings.json values
    async execute(sock, msg, args, config, db, settings) {
        const { chatId, sender, quoted, isGroup, fromMe } = msg;

        // ── Guard: check required args ────────────────────────────────────────
        if (!args.length) {
            return await sock.sendMessage(chatId, {
                text: `❌ Usage: ${this.usage}\nExample: ${this.example}`
            }, { quoted: msg.raw });
        }

        // ── React: show working indicator ─────────────────────────────────────
        await sock.sendMessage(chatId, { react: { text: '⏳', key: msg.raw.key } });

        try {
            // ── Your logic here ───────────────────────────────────────────────

            const result = args.join(' ');

            await sock.sendMessage(chatId, {
                text: `✅ Result: ${result}`
            }, { quoted: msg.raw });

            // ── React: done ───────────────────────────────────────────────────
            await sock.sendMessage(chatId, { react: { text: '✅', key: msg.raw.key } });

        } catch (err) {
            console.error(`[${this.name}] Error:`, err.message);
            await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
            await sock.sendMessage(chatId, {
                text: `❌ *${this.name} failed*\n${err.message}`
            }, { quoted: msg.raw });
        }
    },

    // ── Monitor (optional) ────────────────────────────────────────────────────
    // Runs for EVERY message (not just commands). Use for background monitoring.
    // Remove this function entirely if not needed.
    // async monitor(sock, msg, db, settings) {
    //     // Example: antidelete, autoreact, antilink monitors go here
    // }
};
