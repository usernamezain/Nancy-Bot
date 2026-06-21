// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Scryfall Magic: The Gathering Card Plugin
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
    name: "scryfall",
    aliases: ["mtg", "card"],
    category: "fun",
    description: "Search for Magic: The Gathering cards with multi-result support.",
    usage: ".scryfall [count] <query>",
    example: ".scryfall 2 dragon",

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
                text: `🃏 *Magic: The Gathering Search*\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        await sock.sendMessage(chatId, { react: { text: "🃏", key: msg.raw.key } });
        const progressMsg = await sock.sendMessage(chatId, { text: "🃏 *Summoning cards from Scryfall...*" }, { quoted: msg.raw });

        try {
            const { data } = await axios.get(`https://api.scryfall.com/cards/search`, {
                params: { q: query }
            });

            const results = data.data;
            if (!results || results.length === 0) {
                await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
                return await sock.sendMessage(chatId, { text: `❌ *No cards found:* We couldn't find any results for "${query}".`, edit: progressMsg.key });
            }

            const countToSend = Math.min(results.length, limit);
            let successCount = 0;

            for (let i = 0; i < countToSend; i++) {
                try {
                    const card = results[i];
                    const price = card.prices
                        ? (card.prices.usd ? `$${card.prices.usd}` : (card.prices.eur ? `€${card.prices.eur}` : "N/A"))
                        : "N/A";
                    const imageUrl = card.image_uris
                        ? card.image_uris.normal
                        : (card.card_faces && card.card_faces[0].image_uris ? card.card_faces[0].image_uris.normal : null);

                    let text = `*乂 MTG CARD ${i + 1}/${countToSend} 乂*\n\n`;
                    text += `🃏 *Name:* ${card.name}\n`;
                    text += `📝 *Type:* ${card.type_line}\n`;
                    text += `💧 *Mana Cost:* ${card.mana_cost || "N/A"}\n`;
                    text += `💰 *Price:* ${price}\n\n`;
                    text += `📜 *Oracle Text:*\n_${card.oracle_text || "No text."}_\n\n`;
                    text += `_Summoned via ${config.BOT_NAME}_`;

                    if (imageUrl) {
                        await sock.sendMessage(chatId, {
                            image: { url: imageUrl },
                            caption: text
                        }, { quoted: msg.raw });
                    } else {
                        await sock.sendMessage(chatId, { text: text }, { quoted: msg.raw });
                    }
                    successCount++;
                } catch (e) {
                    console.error("Failed to send card info:", e.message);
                }
            }

            await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
            await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});

        } catch (error) {
            console.error("Scryfall Search Error:", error.message);
            await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
            if (error.response && error.response.status === 404) {
                await sock.sendMessage(chatId, { text: `❌ *No cards found:* We couldn't find any results for "${query}".`, edit: progressMsg.key });
            } else {
                await sock.sendMessage(chatId, { text: `❌ *Scryfall API Error:* Failed to fetch card details.`, edit: progressMsg.key });
            }
        }
    }
};
