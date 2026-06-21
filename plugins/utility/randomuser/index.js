// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Random Persona Generator Plugin
// ─────────────────────────────────────────────────────────────────────────────

const axios = require("axios");

module.exports = {
    name: "randomuser",
    aliases: ["fakeuser", "randomperson", "person", "genuser"],
    category: "utility",
    description: "Generate a random user profile with optional controls.",
    usage: ".person [male|female] [nationality_code]",
    example: ".person female us",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        let gender = "";
        let nat = "";

        args.forEach(arg => {
            const a = arg.toLowerCase();
            if (a === "male" || a === "female") gender = a;
            if (a.length === 2) nat = a; // e.g. 'us', 'gb', 'fr'
        });

        let apiUrl = "https://randomuser.me/api/";
        const params = [];
        if (gender) params.push(`gender=${gender}`);
        if (nat) params.push(`nat=${nat}`);
        if (params.length > 0) apiUrl += `?${params.join("&")}`;

        await sock.sendMessage(chatId, { react: { text: "⏳", key: msg.raw.key } });
        const progressMsg = await sock.sendMessage(chatId, { text: "👤 *Generating random persona...*" }, { quoted: msg.raw });

        try {
            const { data } = await axios.get(apiUrl);
            const user = data.results[0];

            let text = `*乂 RANDOM PERSONA 乂*\n\n`;
            text += `👤 *Name:* ${user.name.title} ${user.name.first} ${user.name.last}\n`;
            text += `⚧ *Gender:* ${user.gender.toUpperCase()}\n`;
            text += `🎂 *Age:* ${user.dob.age} (${new Date(user.dob.date).toLocaleDateString()})\n`;
            text += `📧 *Email:* ${user.email}\n`;
            text += `📱 *Phone:* ${user.phone}\n`;
            text += `📍 *Location:* ${user.location.city}, ${user.location.state}, ${user.location.country}\n`;
            text += `📮 *Postcode:* ${user.location.postcode}\n`;
            text += `🔓 *Login:* ${user.login.username} / ${user.login.password}\n\n`;
            text += `_Generated via ${config.BOT_NAME}_`;

            await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });

            if (user.picture && user.picture.large) {
                await sock.sendMessage(chatId, {
                    image: { url: user.picture.large },
                    caption: text
                }, { quoted: msg.raw });
            } else {
                await sock.sendMessage(chatId, { text: text }, { quoted: msg.raw });
            }

            await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});

        } catch (error) {
            console.error("Random User Error:", error.message);
            await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
            await sock.sendMessage(chatId, { text: `❌ *Failed to generate persona:* ${error.message}`, edit: progressMsg.key });
        }
    }
};
