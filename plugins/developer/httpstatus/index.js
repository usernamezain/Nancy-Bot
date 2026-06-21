// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — HTTP Status Helper Plugin
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");
const { STATUS_CODES } = require("http");

module.exports = {
    name: 'httpstatus',
    aliases: ['http', 'statuscode'],
    category: 'developer',
    description: 'Get visual info and descriptions for HTTP status codes.',
    usage: '.http <code>',
    example: '.http 404',

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        const code = args[0];

        if (!code) {
            return await sock.sendMessage(chatId, {
                text: `❌ *Error:* No HTTP status code provided.\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        await sock.sendMessage(chatId, { react: { text: '⏳', key: msg.raw.key } });

        try {
            const imageUrl = `https://http.cat/${code}.jpg`;
            const description = STATUS_CODES[code] || "Unknown Status";

            // Check if the status code image exists on http.cat
            try {
                await axios.head(imageUrl);
            } catch (e) {
                await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
                return await sock.sendMessage(chatId, { text: `❌ Invalid or unsupported HTTP status code: ${code}` }, { quoted: msg.raw });
            }

            await sock.sendMessage(chatId, {
                image: { url: imageUrl },
                caption: `🌐 *HTTP ${code}: ${description}*\n\n_Powered by http.cat_`
            }, { quoted: msg.raw });

            await sock.sendMessage(chatId, { react: { text: '✅', key: msg.raw.key } });

        } catch (err) {
            console.error(`[httpstatus] Error:`, err.message);
            await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
            await sock.sendMessage(chatId, {
                text: `❌ *Failed to fetch http.cat image:*\n${err.message}`
            }, { quoted: msg.raw });
        }
    }
};
