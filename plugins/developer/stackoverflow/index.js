// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — StackOverflow Search Plugin
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
    name: 'stackoverflow',
    aliases: ['sof', 'stack'],
    category: 'developer',
    description: 'Search for coding solutions on StackOverflow.',
    usage: '.sof <query>',
    example: '.sof javascript filter array',

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        const query = args.join(" ");

        if (!query) {
            return await sock.sendMessage(chatId, {
                text: `❌ *Error:* No query provided.\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        await sock.sendMessage(chatId, { react: { text: '⏳', key: msg.raw.key } });

        try {
            const { data } = await axios.get(`https://api.stackexchange.com/2.3/search/advanced`, {
                params: {
                    order: "desc",
                    sort: "relevance",
                    q: query,
                    site: "stackoverflow",
                    pagesize: 3
                }
            });

            if (!data.items || data.items.length === 0) {
                await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
                return await sock.sendMessage(chatId, { text: `❌ No StackOverflow results found for: "${query}"` }, { quoted: msg.raw });
            }

            let text = `👨‍💻 *StackOverflow Results for: "${query}"*\n\n`;

            data.items.forEach((item, index) => {
                const title = item.title
                    .replace(/&quot;/g, '"')
                    .replace(/&#39;/g, "'")
                    .replace(/&amp;/g, "&")
                    .replace(/&lt;/g, "<")
                    .replace(/&gt;/g, ">");
                text += `*${index + 1}. ${title}*\n`;
                text += `👀 Views: ${item.view_count} | Answered: ${item.is_answered ? "Yes" : "No"} | Score: ${item.score}\n`;
                text += `🔗 Link: ${item.link}\n\n`;
            });

            await sock.sendMessage(chatId, { text: text.trim() }, { quoted: msg.raw });
            await sock.sendMessage(chatId, { react: { text: '✅', key: msg.raw.key } });

        } catch (err) {
            console.error(`[stackoverflow] Error:`, err.message);
            await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
            await sock.sendMessage(chatId, {
                text: `❌ *StackOverflow search failed:*\n${err.message}`
            }, { quoted: msg.raw });
        }
    }
};
