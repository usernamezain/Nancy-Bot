// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — DNS Lookup Plugin
// ─────────────────────────────────────────────────────────────────────────────

const dns = require("node:dns").promises;
const util = require("util");

module.exports = {
    name: 'dns',
    aliases: ['dnslookup', 'resolve'],
    category: 'developer',
    description: 'Lookup DNS records for a domain.',
    usage: '.dns <domain>',
    example: '.dns google.com',

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        const domain = args[0];

        if (!domain) {
            return await sock.sendMessage(chatId, {
                text: `❌ *Error:* No domain provided.\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        await sock.sendMessage(chatId, { react: { text: '⏳', key: msg.raw.key } });

        try {
            const results = {};
            
            // Attempt to fetch multiple record types in parallel or sequentially (gracefully catching failures)
            try { results.A = await dns.resolve4(domain); } catch (e) {}
            try { results.AAAA = await dns.resolve6(domain); } catch (e) {}
            try { results.MX = await dns.resolveMx(domain); } catch (e) {}
            try { results.NS = await dns.resolveNs(domain); } catch (e) {}
            try { results.TXT = await dns.resolveTxt(domain); } catch (e) {}

            let output = `🌐 *DNS Records for ${domain}:*\n\n`;
            
            for (const [type, data] of Object.entries(results)) {
                if (data && data.length > 0) {
                    output += `*${type}:*\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\`\n\n`;
                }
            }

            if (Object.keys(results).length === 0 || output === `🌐 *DNS Records for ${domain}:*\n\n`) {
                output = `❌ *No DNS records found for ${domain}.*`;
            }

            await sock.sendMessage(chatId, { text: output.trim() }, { quoted: msg.raw });
            await sock.sendMessage(chatId, { react: { text: '✅', key: msg.raw.key } });

        } catch (err) {
            console.error(`[dns] Lookup Failed:`, err.message);
            await sock.sendMessage(chatId, { react: { text: '❌', key: msg.raw.key } });
            await sock.sendMessage(chatId, {
                text: `❌ *DNS Lookup Failed:*\n${err.message}`
            }, { quoted: msg.raw });
        }
    }
};
