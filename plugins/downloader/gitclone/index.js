// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Git Clone Downloader Plugin
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
    name: "gitclone",
    aliases: ["clone", "gitdown"],
    category: "downloader",
    description: "Download a public GitHub repository as a ZIP archive.",
    usage: ".clone <github_url>",
    example: ".clone https://github.com/expressjs/express",

    ownerOnly: false,
    groupOnly: false,
    privateOnly: false,

    async execute(sock, msg, args, config, db, settings) {
        const { chatId } = msg;
        const url = args[0];

        if (!url) {
            return await sock.sendMessage(chatId, {
                text: `❌ *Error:* No GitHub URL provided.\n\n*Usage:* \`${this.usage}\`\n*Example:* \`${this.example}\``
            }, { quoted: msg.raw });
        }

        const regex = /(?:https|git)(?::\/\/|@)github\.com[\/:]([^\/:]+)\/(.+)/i;
        const match = url.match(regex);

        if (!match) {
            return await sock.sendMessage(chatId, { text: "❌ *Invalid GitHub URL.* Please provide a valid repository link." }, { quoted: msg.raw });
        }

        const [_, user, repo] = match;
        const repoName = repo.replace(".git", "").split("?")[0];
        const zipUrl = `https://github.com/${user}/${repoName}/archive/refs/heads/main.zip`;

        await sock.sendMessage(chatId, { react: { text: "⏳", key: msg.raw.key } });
        const progressMsg = await sock.sendMessage(chatId, { text: `📦 Fetching ZIP archive for *${repoName}* (trying main branch)...` }, { quoted: msg.raw });

        try {
            await sock.sendMessage(chatId, {
                document: { url: zipUrl },
                fileName: `${repoName}.zip`,
                mimetype: "application/zip",
                caption: `✅ *Repository:* ${user}/${repoName}\n\nDownloaded via ${config.BOT_NAME}`
            }, { quoted: msg.raw });

            await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
            await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});

        } catch (e) {
            // Fallback to master branch
            try {
                const fallbackUrl = `https://github.com/${user}/${repoName}/archive/refs/heads/master.zip`;
                await sock.sendMessage(chatId, { text: `⚠️ 'main' branch not found. Fetching from 'master' branch...`, edit: progressMsg.key });
                
                await sock.sendMessage(chatId, {
                    document: { url: fallbackUrl },
                    fileName: `${repoName}.zip`,
                    mimetype: "application/zip",
                    caption: `✅ *Repository:* ${user}/${repoName} (master branch)\n\nDownloaded via ${config.BOT_NAME}`
                }, { quoted: msg.raw });

                await sock.sendMessage(chatId, { react: { text: "✅", key: msg.raw.key } });
                await sock.sendMessage(chatId, { delete: progressMsg.key }).catch(() => {});
            } catch (err) {
                await sock.sendMessage(chatId, { react: { text: "❌", key: msg.raw.key } });
                await sock.sendMessage(chatId, { text: "❌ *Download Failed:* The repository might be private, or neither 'main' nor 'master' branches exist.", edit: progressMsg.key });
            }
        }
    }
};
