// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Microlink Web Preview Plugin
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
    name: "microlink",
    aliases: ["mlink", "ssweb", "webinfo"],
    category: "utility",
    description: "Get metadata and a screenshot of any website.",
    usage: ".mlink <url>",
    example: ".mlink https://google.com",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        let url = args[0];

        if (!url) {
            return await sock.sendMessage(chatId, {
                text: `❌ *Error:* No URL provided.\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        if (!url.startsWith("http")) {
            url = "https://" + url;
        }

        await sock.sendMessage(chatId, { react: { text: "⏳", key: msg.raw.key } });
        const progressMsg = await sock.sendMessage(chatId, { text: "🔍 *Analyzing website...*" }, { quoted: msg.raw });

        try {
            const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=true`;
            const { data } = await axios.get(apiUrl);

            if (data.status !== "success") {
                await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
                return await sock.sendMessage(chatId, { text: `❌ *Failed to process URL:* ${data.message || "Unknown error"}` }, { quoted: msg.raw });
            }

            const { title, description, image, publisher, date } = data.data;
            const screenshotUrl = data.data.screenshot ? data.data.screenshot.url : null;

            let text = `*乂 WEB PREVIEW 乂*\n\n`;
            text += `🌐 *Title:* ${title || "No Title"}\n`;
            if (description) text += `📝 *Description:* ${description.slice(0, 200)}...\n`;
            if (publisher) text += `🏢 *Publisher:* ${publisher}\n`;
            if (date) text += `📅 *Date:* ${new Date(date).toLocaleDateString()}\n\n`;
            text += `🔗 *Source:* ${url}\n\n`;
            text += `_Captured via ${config.BOT_NAME}_`;

            const mediaUrl = screenshotUrl || (image ? image.url : null);

            await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });

            if (mediaUrl) {
                await sock.sendMessage(chatId, {
                    image: { url: mediaUrl },
                    caption: text
                }, { quoted: msg.raw });
            } else {
                await sock.sendMessage(chatId, { text: text }, { quoted: msg.raw });
            }

            await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});

        } catch (error) {
            console.error("Microlink Error:", error.message);
            await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
            await sock.sendMessage(chatId, { text: `❌ *Failed to fetch website preview:* ${error.message}`, edit: progressMsg.key });
        }
    }
};
