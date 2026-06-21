// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Image Search Plugin
// ─────────────────────────────────────────────────────────────────────────────

const gis = require("g-i-s");

module.exports = {
    name: "image",
    aliases: ["img", "googleimage"],
    category: "search",
    description: "Search for images on Google using keyless scraper.",
    usage: ".img [count] <query>",
    example: ".img 2 cats",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        let limit = 1;
        let query = "";

        if (args[0] && !isNaN(args[0])) {
            limit = parseInt(args[0]);
            query = args.slice(1).join(" ");
        } else {
            query = args.join(" ");
        }

        if (limit > 4) limit = 4;
        if (limit < 1) limit = 1;

        if (!query) {
            return await sock.sendMessage(chatId, {
                text: `🖼️ *Image Search*\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\` (Sends 2 image results, max 4)`
            }, { quoted: msg.raw });
        }

        await sock.sendMessage(chatId, { react: { text: "🔍", key: msg.raw.key } });
        const progressMsg = await sock.sendMessage(chatId, { text: `🔍 *Searching Google Images for:* "${query}"...` }, { quoted: msg.raw });

        try {
            const results = await new Promise((resolve, reject) => {
                gis(query, (error, res) => {
                    if (error) reject(error);
                    else resolve(res);
                });
            });

            if (!results || results.length === 0) {
                await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
                return await sock.sendMessage(chatId, { text: `❌ *No images found* for "${query}". Try a different term.`, edit: progressMsg.key });
            }

            const countToSend = Math.min(results.length, limit);
            let successCount = 0;

            for (let i = 0; i < countToSend; i++) {
                try {
                    const imageUrl = results[i].url;
                    await sock.sendMessage(chatId, {
                        image: { url: imageUrl },
                        caption: `*乂 IMAGE RESULT ${i + 1}/${countToSend} 乂*\n\n🔍 *Query:* ${query}\n\n_Searched via ${config.BOT_NAME}_`
                    }, { quoted: msg.raw });
                    successCount++;
                } catch (e) {
                    console.error("Failed to send image result:", e.message);
                }
            }

            if (successCount > 0) {
                await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
                await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});
            } else {
                await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
                await sock.sendMessage(chatId, { text: "❌ Failed to load image preview headers. Please try again.", edit: progressMsg.key });
            }

        } catch (error) {
            console.error("Image Search Error:", error.message);
            await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
            await sock.sendMessage(chatId, { text: `❌ *Image search failed:* ${error.message}`, edit: progressMsg.key });
        }
    }
};
